/** Compares a deck list with a collection: owned and missing copies, deck rules and cost. */
import type { DeckLine, DeckLineError } from "./deckList";
import { langLabel } from "./language";
import { formatMoney } from "./currency";
import type { CardVersion, FoundCard } from "./services/CardEquivalenceService";
import type { AggregatedCard } from "./services/CollectionService";

const DECK_SIZE = 60;
const COPY_LIMIT = 4;

/** A card of a deck list, with every line that asks for a version of it. */
export interface DeckEntry extends FoundCard {
	lines: DeckLine[];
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
}

export interface DeckCard extends DeckEntry {
	/** Copies you own, no more than `need`. */
	have: number;
	owned: OwnedVersion[];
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
}

/** The cheapest way to buy the missing copies of a card. */
export interface MissingCard {
	card: DeckEntry;
	copies: number;
	/** Undefined when no version has a price. */
	cheapest?: { price: number; setName: string; number: string };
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
const versionKey = (id: string, lang: CardVersion["lang"]): string => `${lang}:${id}`;

/** The copies in a collection. Each can be taken once. */
export class CardPool {
	private byVersion = new Map<string, OwnedVersion[]>();
	private taken = new Map<OwnedVersion, number>();

	constructor(owned: AggregatedCard[]) {
		for (const { id, setName, number, language, quantity } of owned) {
			if (quantity <= 0) continue;
			const label = langLabel(language, "EN");
			const key = versionKey(id, label === "JA" ? "ja" : "en");
			const versions = this.byVersion.get(key) ?? [];
			const same = versions.find((v) => v.language === label);
			if (same) same.quantity += quantity;
			else versions.push({ setName, number, language: label, quantity });
			this.byVersion.set(key, versions);
		}
	}

	owned(versions: CardVersion[]): OwnedVersion[] {
		return versions.flatMap((v) => this.byVersion.get(versionKey(v.id, v.lang)) ?? []);
	}

	/** Take up to `copies` copies that are still free; returns what was taken of each version. */
	take(versions: CardVersion[], copies: number): OwnedVersion[] {
		const out: OwnedVersion[] = [];
		for (const version of this.owned(versions)) {
			const taken = this.taken.get(version) ?? 0;
			const quantity = Math.min(copies, version.quantity - taken);
			if (quantity <= 0) continue;
			this.taken.set(version, taken + quantity);
			out.push({ ...version, quantity });
			copies -= quantity;
		}
		return out;
	}
}

/** Count the copies in `pool` of each card, and take them out of it. */
export function countDeck(contents: DeckContents, pool: CardPool): Deck {
	// Certain copies go first, so that a copy two cards could use fills the one it surely belongs to.
	const counted = contents.cards.map((card) => {
		const certain = card.versions.filter((v) => !v.check);
		return { ...card, owned: pool.owned(certain), have: countCopies(pool.take(certain, card.need)) };
	});
	const cards = counted.map((card) => ({
		...card,
		toCheck: pool.take(card.versions.filter((v) => v.check), card.need - card.have),
	}));
	const have = cards.reduce((sum, c) => sum + c.have, 0);
	const need = cards.reduce((sum, c) => sum + c.need, 0);
	return { ...contents, cards, have, missing: need - have, unknown: contents.total - need };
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

/** One message per reason: offline, every line can fail for the same one. */
export function errorMessages(errors: DeckLineError[]): string[] {
	const byReason = new Map<string, DeckLineError[]>();
	for (const e of errors) byReason.set(e.reason, [...(byReason.get(e.reason) ?? []), e]);
	return [...byReason].map(([reason, lines]) =>
		lines.length > 1
			? `Lines ${lines.map((l) => l.line).join(", ")} not counted: ${reason}.`
			: `Line ${lines[0].line} not counted: “${lines[0].text}”, ${reason}.`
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
