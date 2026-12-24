import type { TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CollectionEntry, TcgdexCardBrief } from "../types";
import { buyable, CardPool, certainVersions, countCopies, Deck, MissingCard } from "../deck";
import {
	addLine,
	changeCopies,
	DeckLine,
	parseDeckList,
	printText,
	removeLine,
	setWithNumber,
	tcgLivePrint,
} from "../deckList";
import { editDeckList, withBuilt } from "../deckNote";
import { mapParallel, REQUESTS_AT_ONCE } from "../parallel";
import { setAndNumber } from "../setAndNumber";
import { defaultVariantForCard } from "../variants";
import { isPocketId } from "./ApiService";
import { buildEntryFromCard } from "./buildEntry";
import type { DeckPlace } from "./DeckLibrary";

const MAX_RESULTS = 40;
/** "PR-SV 44", "Dragapult ex 130": a set code or a name, and a number. */
const WITH_NUMBER = /^(.+?)[\s-]+([A-Za-z]{0,3}\d{1,4}[A-Za-z]?)$/;

function codeAndNumber(text: string): { code: string; num: string } | null {
	const match = text.match(WITH_NUMBER);
	return match ? { code: match[1], num: match[2] } : setAndNumber(text);
}

/** What "Add missing to wishlist" did, in copies. */
export interface WishlistResult {
	added: number;
	/** Copies of cards that could not be loaded. */
	failed: number;
	/** Added copies that may not be the cheapest version, since some could not be loaded. */
	unsure: number;
}

/** Changes deck notes, and adds the cards a deck is missing to a wishlist. */
export class DeckEditor {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** Mark the decks of a note as built, or not. */
	setBuilt(file: TFile, built: boolean): Promise<void> {
		return this.modify(file, (content) => withBuilt(content, built));
	}

	/** Add copies to a line of a deck list, or take them off it. The line keeps at least one. */
	changeCopies(deck: DeckPlace, line: DeckLine, change: number): Promise<void> {
		return this.editList(deck, (list) => changeCopies(list, line, change));
	}

	removeLine(deck: DeckPlace, line: DeckLine): Promise<void> {
		return this.editList(deck, (list) => removeLine(list, line));
	}

	/** Add a copy of a card, on its line if the list has one. */
	async addCard(place: DeckPlace, card: TcgdexCardBrief): Promise<void> {
		const { deckLibrary, decks, equivalence } = this.plugin;
		const added = await equivalence.versionsOf(card.id, "en");
		if (added.status === "unavailable") throw new Error("it could not be loaded, check your connection");
		if (added.status === "unrecognized") throw new Error("it can't be used in a deck");
		const text = await this.lineFor(card);
		const cards = (await deckLibrary.count(place))?.deck.cards ?? [];
		const printsOf = (lines: DeckLine[]): string[] => lines.map((l) => printText(l.text));
		// The list may have changed since it was counted, so lines are matched by what they say.
		const same = new Set([printText(text), ...printsOf(await decks.linesOf(card, cards.flatMap((c) => c.lines)))]);
		const peers = new Set(printsOf(cards.filter((c) => c.category === added.category).flatMap((c) => c.lines)));
		await this.editList(place, (list) => {
			const line = parseDeckList(list).lines.find((l) => same.has(printText(l.text)));
			return line ? changeCopies(list, line, 1) : addLine(list, text, (l) => peers.has(printText(l.text)));
		});
	}

	/**
	 * English cards by set code and number, or by name with or without a
	 * number; from the newest set to the oldest. `deep` allows loading sets
	 * until one has the code.
	 */
	async search(text: string, deep: boolean): Promise<TcgdexCardBrief[]> {
		const { api } = this.plugin;
		const direct = codeAndNumber(text);
		if (direct && !/\s/.test(direct.code)) {
			const { set, number } = tcgLivePrint(direct.code.toUpperCase(), direct.num.toUpperCase());
			const setId = "id" in set ? set.id : await api.resolveSetCode(direct.code, "en", deep);
			const found = setId ? await api.findCardsInSet(setWithNumber(setId, number), number, "en") : { cards: [] };
			const cards = found.cards.filter((c) => !isPocketId(c.id));
			if (cards.length) return cards;
		}
		const query = direct ? { name: direct.code, number: direct.num } : { name: text };
		const [found, sets] = await Promise.all([api.searchCards(query, "en", Infinity), api.getSets("en")]);
		const age = new Map(sets.map((s, i) => [s.id, sets.length - i]));
		const ageOf = (card: TcgdexCardBrief): number => age.get(api.setIdFromCardId(card.id)) ?? sets.length;
		return found
			.filter((c) => !isPocketId(c.id))
			.sort((a, b) => ageOf(a) - ageOf(b))
			.slice(0, MAX_RESULTS);
	}

	/**
	 * Bring a wishlist up to the copies a deck is missing, with the cheapest
	 * version of each card. Any version already on it counts, so running it
	 * again adds nothing.
	 */
	async addMissing(deck: Deck, wishlist: TFile): Promise<WishlistResult> {
		const { collection, decks, markdown, writer } = this.plugin;
		const { cards } = await decks.priceMissing(deck.cards, () => true);
		/** The cards the wishlist needs more copies of. */
		const lacking = (content: string): MissingCard[] => {
			collection.requireList(content, "wishlist");
			const listed = new CardPool(markdown.parseEntries(content));
			return cards.flatMap((missing) => {
				const copies = missing.copies - countCopies(listed.take(certainVersions(missing.card), missing.copies));
				return copies > 0 ? [{ ...missing, copies }] : [];
			});
		};
		const entries = new Map(
			await mapParallel(lacking(await writer.read(wishlist)), REQUESTS_AT_ONCE, async (missing) => {
				return [missing.card, await this.wishlistEntry(missing)] as const;
			})
		);
		const result: WishlistResult = { added: 0, failed: 0, unsure: 0 };
		if (!entries.size) return result;
		await writer.enqueue(() =>
			writer.modify(wishlist, (content) => {
				for (const { card, copies, incomplete } of lacking(content)) {
					const entry = entries.get(card);
					if (!entry) {
						result.failed += copies;
						continue;
					}
					content = writer.withEntry(content, entry, copies);
					result.added += copies;
					if (incomplete) result.unsure += copies;
				}
				return content;
			})
		);
		return result;
	}

	/** The wishlist row for a missing card; null if the card can't be loaded. */
	private async wishlistEntry({ card, copies, cheapest }: MissingCard): Promise<CollectionEntry | null> {
		const id = card.versions.find(buyable)?.id;
		const print = cheapest?.print ?? (id ? await this.plugin.api.getCard(id, "en") : null);
		if (!print) return null;
		const variant = cheapest?.variant ?? defaultVariantForCard(print);
		// The market price, like every other row, also when the cheapest offer is above it.
		return buildEntryFromCard(this.plugin, print, variant, "en", copies, this.plugin.price.priceFor(print, variant));
	}

	/** The line for one copy of a card, in the format of TCG Live if its set has a code there. */
	private async lineFor(card: TcgdexCardBrief): Promise<string> {
		const { api, decks } = this.plugin;
		const setId = api.setIdFromCardId(card.id);
		const number = card.localId ?? card.id.slice(setId.length + 1);
		const code = await api.setAbbreviation(setId, "en");
		const texts = [
			...(code ? [`1 ${card.name} ${code} ${number.replace(/^0+(?=\d)/, "")}`] : []),
			`1 ${card.name} ${card.id}`,
		];
		for (const text of texts) {
			if ((await decks.linesOf(card, parseDeckList(text).lines)).length) return text;
		}
		throw new Error("a deck list can't name its set and number");
	}

	private editList({ file, index }: DeckPlace, edit: (list: string) => string): Promise<void> {
		return this.modify(file, (content) => editDeckList(content, index, edit));
	}

	private async modify(file: TFile, fn: (content: string) => string): Promise<void> {
		const { deckLibrary, writer } = this.plugin;
		await writer.enqueue(() => writer.modify(file, fn));
		await deckLibrary.update(file);
	}
}
