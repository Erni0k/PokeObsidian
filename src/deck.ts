/** Compares deck lists with a collection: owned, reserved and missing copies, deck rules and cost. */
import type { DeckLineError, FoundLine } from "./deckList";
import { langLabel } from "./language";
import { mergeLocations } from "./location";
import { formatMoney } from "./currency";
import type { CardVersion, FoundCard } from "./services/CardEquivalenceService";
import type { CollectionEntry, TcgdexCardFull } from "./types";

const DECK_SIZE = 60;
const COPY_LIMIT = 4;

/** The parts of a deck, by the category of their cards. */
export const DECK_SECTIONS = [
	{ category: "Pokemon", title: "Pokémon" },
	{ category: "Trainer", title: "Trainer" },
	{ category: "Energy", title: "Energy" },
];

/** A card of a deck list, with every line that asks for a version of it. */
export interface DeckEntry extends FoundCard {
	lines: FoundLine[];
	/** Copies on all of `lines`. */
	need: number;
}

/** A deck list with its cards looked up. */
export interface DeckContents<Card extends DeckEntry = DeckEntry> {
	cards: Card[];
	/** Lines that could not be read or found. */
	errors: DeckLineError[];
	/** Messages about lines whose set and number belong to another card than their name. */
	notes: string[];
	/** Copies on every card line, found or not. */
	total: number;
	/** Whether some card data could not be loaded, so that looking up again can find more. */
	incomplete: boolean;
}

/** Copies you own of one version of a deck card. */
export interface OwnedVersion {
	setName: string;
	number: string;
	language: string;
	quantity: number;
	/** Where you keep all copies of this version. */
	location?: string;
}

/** Copies of a card that a deck uses. */
export interface CopiesInDeck {
	deck: string;
	quantity: number;
}

export interface DeckCard extends DeckEntry {
	/** Copies you own that no other built deck uses, no more than `need`. */
	have: number;
	/** Every copy you own, also those in other decks. */
	owned: OwnedVersion[];
	/** Copies in other built decks. */
	elsewhere: CopiesInDeck[];
	/** Copies that could fill what is still missing, if these versions are the same card. */
	toCheck: OwnedVersion[];
}

/** A deck compared with a collection. */
export interface Deck extends DeckContents<DeckCard> {
	have: number;
	/** Copies you don't own of the cards that were found. */
	missing: number;
	/** Copies on lines whose card was not found. */
	unknown: number;
	/** Other built decks whose cards could not all be loaded, so that copies they use look free. */
	uncertain: string[];
}

/** A deck to count with the others. */
export interface DeckToCount {
	name: string;
	contents: DeckContents;
}

export interface LoadedDeck extends DeckToCount {
	built: boolean;
}

/** The cheapest way to buy the missing copies of a card. */
export interface MissingCard {
	card: DeckEntry;
	copies: number;
	/** Undefined when no version has a price. */
	cheapest?: { price: number; variant: string; print: TcgdexCardFull };
	/** Whether some versions could not be loaded, so that a cheaper one may exist. */
	incomplete: boolean;
}

/** Prices of the missing cards, all in one currency. */
export interface MissingPrices {
	cards: MissingCard[];
	currency: string;
	sourceLabel: string;
}

export function countCopies(versions: { quantity: number }[]): number {
	return versions.reduce((sum, v) => sum + v.quantity, 0);
}

/** An id only names a card together with its language. */
export const versionKey = (id: string, lang: CardVersion["lang"]): string => `${lang}:${id}`;

/** The {@link versionKey} of a row of a card table. */
export const ownedKey = ({ id, language }: Pick<CollectionEntry, "id" | "language">): string =>
	versionKey(id, langLabel(language, "EN") === "JA" ? "ja" : "en");

/** A row of a card table, as far as decks need it. */
export type OwnedCard = Pick<CollectionEntry, "id" | "setName" | "number" | "language" | "quantity" | "location">;

/** The copies in card tables. Each can be taken once. */
export class CardPool {
	private byVersion = new Map<string, OwnedVersion[]>();
	private taken: { version: OwnedVersion; quantity: number; deck?: DeckToCount }[] = [];

	constructor(rows: OwnedCard[]) {
		for (const { id, setName, number, language, quantity, location } of rows) {
			if (quantity <= 0) continue;
			const label = langLabel(language, "EN");
			const key = ownedKey({ id, language });
			const versions = this.byVersion.get(key) ?? [];
			const same = versions.find((v) => v.language === label);
			if (same) {
				same.quantity += quantity;
				same.location = mergeLocations(same.location, location);
			} else versions.push({ setName, number, language: label, quantity, location });
			this.byVersion.set(key, versions);
		}
	}

	owned(versions: CardVersion[]): OwnedVersion[] {
		return versions.flatMap((v) => this.byVersion.get(versionKey(v.id, v.lang)) ?? []);
	}

	/** Take up to `copies` copies that are still free, for `deck` if they are certain; returns what was taken of each version. */
	take(versions: CardVersion[], copies: number, deck?: DeckToCount): OwnedVersion[] {
		const out: OwnedVersion[] = [];
		for (const version of this.owned(versions)) {
			const taken = countCopies(this.taken.filter((t) => t.version === version));
			const quantity = Math.min(copies, version.quantity - taken);
			if (quantity <= 0) continue;
			this.taken.push({ version, quantity, deck });
			out.push({ ...version, quantity });
			copies -= quantity;
		}
		return out;
	}

	/** The copies taken for decks other than `deck`. */
	elsewhere(versions: CardVersion[], deck: DeckToCount): CopiesInDeck[] {
		const owned = this.owned(versions);
		const byDeck = new Map<DeckToCount, number>();
		for (const t of this.taken) {
			if (!t.deck || t.deck === deck || !owned.includes(t.version)) continue;
			byDeck.set(t.deck, (byDeck.get(t.deck) ?? 0) + t.quantity);
		}
		return [...byDeck].map(([{ name }, quantity]) => ({ deck: name, quantity }));
	}
}

/** The versions that surely are the card. */
export const certainVersions = (card: DeckEntry): CardVersion[] => card.versions.filter((v) => !v.check);

/** Whether missing copies can be bought in this version. */
export function buyable(version: CardVersion): boolean {
	// Many tournaments outside Japan don't allow Japanese cards.
	return version.lang === "en" && !version.check;
}

/**
 * Count the copies you own of a deck's cards. The `built` decks take theirs
 * first, in order; `deck` is one of them if it is built, or else gets what is left.
 * `tradeCandidates` has to keep the copies this counts.
 */
export function countDeck(deck: DeckToCount, built: DeckToCount[], owned: OwnedCard[]): Deck {
	const { contents } = deck;
	const pool = new CardPool(owned);
	const takeCertain = (d: DeckToCount): number[] =>
		d.contents.cards.map((c) => countCopies(pool.take(certainVersions(c), c.need, d)));
	const reserved = new Map(built.map((d) => [d, takeCertain(d)]));
	const have = reserved.get(deck) ?? takeCertain(deck);

	const cards = contents.cards.map((card, i) => ({
		...card,
		have: have[i],
		owned: pool.owned(certainVersions(card)),
		elsewhere: pool.elsewhere(certainVersions(card), deck),
		// Certain copies were taken first, so a copy two cards could use fills the one it surely belongs to.
		toCheck: pool.take(card.versions.filter((v) => v.check), card.need - have[i]),
	}));
	const total = have.reduce((sum, n) => sum + n, 0);
	const need = cards.reduce((sum, c) => sum + c.need, 0);
	return {
		...contents,
		cards,
		have: total,
		missing: need - total,
		unknown: contents.total - need,
		uncertain: built.filter((d) => d !== deck && d.contents.incomplete).map((d) => d.name),
	};
}

/** Whether a card can be played in Standard: any legal version makes the others legal too. */
export function standardLegal(card: DeckEntry): "yes" | "no" | "check" {
	const legal = card.versions.filter((v) => v.standard);
	if (!legal.length) return "no";
	return legal.some((v) => !v.check) ? "yes" : "check";
}

/** What is wrong with the deck itself, whatever cards you own. */
export function deckWarnings({ cards, total }: DeckContents): string[] {
	const warnings: string[] = [];
	if (total !== DECK_SIZE) warnings.push(`The list has ${total} cards. A deck needs ${DECK_SIZE}.`);
	// Cards with the same name share the limit, even if they work differently.
	const copies = new Map<string, number>();
	for (const c of cards) {
		if (!c.basicEnergy) copies.set(c.name, (copies.get(c.name) ?? 0) + c.need);
	}
	const over = [...copies].filter(([, count]) => count > COPY_LIMIT).map(([name, count]) => `${name} (${count})`);
	if (over.length) warnings.push(`More than ${COPY_LIMIT} cards with the same name: ${over.join(", ")}.`);
	return warnings;
}

/**
 * One message per reason, since offline every line can fail for the same one.
 * `outcome` is what didn't happen to the lines.
 */
export function errorMessages(errors: DeckLineError[], outcome = "counted"): string[] {
	const byReason = new Map<string, DeckLineError[]>();
	for (const e of errors) byReason.set(e.reason, [...(byReason.get(e.reason) ?? []), e]);
	return [...byReason].map(([reason, lines]) =>
		lines.length > 1
			? `Lines ${lines.map((l) => l.line).join(", ")} not ${outcome}: ${reason}.`
			: `Line ${lines[0].line} not ${outcome}: “${lines[0].text}”, ${reason}.`
	);
}

/** "€3.40 for the cheapest versions", with the copies that have no price. */
export function missingCost({ cards, currency }: MissingPrices): string {
	const cost = cards.reduce((sum, m) => sum + (m.cheapest?.price ?? 0) * m.copies, 0);
	if (!cost) return "no prices found";
	const unpriced = cards.reduce((sum, m) => sum + (m.cheapest ? 0 : m.copies), 0);
	const note = unpriced ? `, ${unpriced} without a price` : "";
	return `${formatMoney(cost, currency)} for the cheapest versions${note}`;
}

/** "Dragapult ×2, Charizard ×1" */
export function copiesText(copies: CopiesInDeck[]): string {
	return copies.map(({ deck, quantity }) => `${deck}\u00a0×${quantity}`).join(", ");
}

/** How many of the missing cards other built decks use; empty when there are none. */
export function reservedNote({ cards }: Deck): string {
	const short = cards.filter((c) => c.have < c.need && c.elsewhere.length);
	const copies = short.reduce((sum, c) => sum + Math.min(c.need - c.have, countCopies(c.elsewhere)), 0);
	if (!copies) return "";
	const decks = [...new Set(short.flatMap((c) => c.elsewhere.map((e) => e.deck)))];
	return `${copies} of the missing cards ${copies === 1 ? "is" : "are"} in other built decks: ${decks.join(", ")}.`;
}

/** Which cards can't be played in Standard. */
export function standardNote(cards: DeckEntry[]): string {
	const names = (legal: "no" | "check"): string =>
		[...new Set(cards.filter((c) => standardLegal(c) === legal).map((c) => c.name))].join(", ");
	const no = names("no");
	const check = names("check");
	const notes: string[] = [];
	if (no) notes.push(`Not legal in Standard: ${no}.`);
	if (check) notes.push(`Legal in Standard only if a version to check is the same card: ${check}.`);
	return notes.join(" ") || "Every card found is legal in Standard.";
}
