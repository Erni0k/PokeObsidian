import type { TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { TcgdexCardBrief } from "../types";
import { buyable, DeckCard, DeckContents, DeckEntry, MissingPrices } from "../deck";
import { DeckLine, FoundLine, isGameOnlyCode, parseDeckList, setWithNumber } from "../deckList";
import { sameName } from "../gameText";
import { createNote, findNote, safeNoteName } from "../notes";
import { mapParallel, REQUESTS_AT_ONCE } from "../parallel";
import { sameNumber } from "./ApiService";
import type { EquivalenceResult, FoundCard } from "./CardEquivalenceService";

const UNAVAILABLE = "could not be loaded, check your connection";

/** Why a line has no card. */
interface Failure {
	status: "failed";
	reason: string;
	/** Whether it can succeed later, with a connection. */
	retry: boolean;
}

/** The card of a line, and its id if the line names the print. */
interface Identified {
	status: "found";
	card: FoundCard;
	id?: string;
}

/** Looks up the cards of deck lists, prices the missing ones and creates deck notes. */
export class DeckService {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** Read a deck list and find its cards. */
	async lookUp(source: string): Promise<DeckContents> {
		const { lines, errors } = parseDeckList(source);
		const setIds = await this.setIds(lines);
		const found = await mapParallel(lines, REQUESTS_AT_ONCE, async (line) => ({
			line,
			result: await this.identify(line, setIds),
		}));

		const cards: DeckEntry[] = [];
		const notes: string[] = [];
		let incomplete = false;
		for (const { line: read, result } of found) {
			if (result.status === "failed") {
				errors.push({ line: read.line, text: read.text, reason: result.reason });
				incomplete ||= result.retry;
				continue;
			}
			const { card, id } = result;
			const line: FoundLine = { ...read, id };
			incomplete ||= !card.complete;
			if (!sameName(line.name, card.name)) {
				notes.push(`Line ${line.line}: “${line.text}” is counted as ${card.name}, the card with that set and number.`);
			}
			const same = cards.find((c) => c.versions.some((v) => !v.check && v.id === card.versions[0].id));
			if (same) {
				same.lines.push(line);
				same.need += line.count;
			} else cards.push({ ...card, lines: [line], need: line.count });
		}
		return {
			cards,
			errors: errors.sort((a, b) => a.line - b.line),
			notes,
			total: lines.reduce((sum, l) => sum + l.count, 0),
			incomplete,
		};
	}

	/** The cheapest certain version of every card with missing copies. Stops loading once `wanted` says no. */
	async priceMissing(cards: DeckCard[], wanted: () => boolean): Promise<MissingPrices> {
		const { api, price } = this.plugin;
		const missing = cards.filter((c) => c.need > c.have);
		const ids = missing.flatMap((c) => c.versions.filter(buyable).map((v) => v.id));
		const loaded = await mapParallel(ids, REQUESTS_AT_ONCE, async (id) => (wanted() ? api.getCard(id, "en") : null));
		// Priced in one go: the price source, and with it the currency, can change while cards load.
		const byId = new Map(loaded.flatMap((card) => (card ? [[card.id, card]] : [])));
		return {
			currency: price.currency,
			sourceLabel: price.sourceLabel,
			cards: missing.map((card) => {
				const versions = card.versions.filter(buyable);
				const offers = versions.flatMap(({ id }) => {
					const print = byId.get(id);
					const cheapest = print && price.cheapestVariant(print);
					return cheapest ? [{ ...cheapest, print }] : [];
				});
				return {
					card,
					copies: card.need - card.have,
					cheapest: offers.sort((a, b) => a.price - b.price)[0],
					incomplete: versions.some((v) => !byId.has(v.id)),
				};
			}),
		};
	}

	/** Those of `lines` that ask for exactly this print. */
	async linesOf(card: TcgdexCardBrief, lines: DeckLine[]): Promise<DeckLine[]> {
		const setIds = await this.setIds(lines);
		const cardSet = this.plugin.api.setIdFromCardId(card.id);
		return lines.filter((line) => {
			const setId = "id" in line.set ? line.set.id : setIds.get(line.set.code);
			return !!setId && setWithNumber(setId, line.number) === cardSet && sameNumber(card.localId, line.number);
		});
	}

	/** Create a deck note in the collection folder; throws when there is one with that name. */
	async create(name: string, list: string): Promise<TFile> {
		const { app, settings } = this.plugin;
		const title = safeNoteName(name);
		if (!title) throw new Error("enter a name for the deck");
		const path = [settings.collectionFolder.trim(), "Decks", `${title}.md`].filter(Boolean).join("/");
		if (findNote(app.vault, path)) throw new Error(`there is already a deck named “${title}”`);
		// A code fence copied along with the list would end the block early.
		const lines = list.split(/\r?\n/).filter((line) => !line.trim().startsWith("```"));
		const content = `# ${title}\n\n\`\`\`pokemon-deck\n${lines.join("\n").trim()}\n\`\`\`\n`;
		return createNote(app.vault, path, content);
	}

	/** Set ids of the codes in a list. One at a time, since each unknown code loads sets until it is found. */
	private async setIds(lines: DeckLine[]): Promise<Map<string, string | undefined>> {
		const codes = new Set(lines.flatMap((l) => ("code" in l.set ? [l.set.code] : [])));
		const ids = new Map<string, string | undefined>();
		for (const code of codes) {
			ids.set(code, isGameOnlyCode(code) ? undefined : await this.plugin.api.resolveSetCode(code, "en", true));
		}
		return ids;
	}

	private async identify(line: DeckLine, setIds: Map<string, string | undefined>): Promise<Identified | Failure> {
		const code = "code" in line.set ? line.set.code : undefined;
		const setId = "id" in line.set ? line.set.id : setIds.get(line.set.code);
		if (code && isGameOnlyCode(code)) {
			return this.identifyByName(line, `only TCG Live knows ${code}, use the set and number on the card`, false);
		}
		if (!setId) {
			// Offline, an unknown code looks the same as one whose set isn't loaded yet.
			return this.identifyByName(line, `set ${code} not found, check the code and your connection`, true);
		}
		const set = await this.plugin.api.getSet(setWithNumber(setId, line.number), "en");
		if (!set) {
			const sets = await this.plugin.api.getSets("en");
			if (!sets.length || sets.some((s) => s.id === setId)) return { status: "failed", reason: UNAVAILABLE, retry: true };
			return this.identifyByName(line, `there is no set ${setId}`, false);
		}
		const card = set.cards?.find((c) => sameNumber(c.localId, line.number));
		if (!card) return this.identifyByName(line, `${set.name} has no card ${line.number}`, false);
		const result = await this.plugin.equivalence.versionsOf(card.id, "en");
		return this.foundOr(result, "this card can't be used in a deck", false, card.id);
	}

	/** Trainers and energy can be found without their print. */
	private async identifyByName(line: DeckLine, reason: string, retry: boolean): Promise<Identified | Failure> {
		return this.foundOr(await this.plugin.equivalence.versionsOfName(line.name), reason, retry);
	}

	private foundOr(result: EquivalenceResult, reason: string, retry: boolean, id?: string): Identified | Failure {
		if (result.status === "found") return { status: "found", card: result, id };
		if (result.status === "unavailable") return { status: "failed", reason: UNAVAILABLE, retry: true };
		return { status: "failed", reason, retry };
	}
}
