/** What counts as owned and as missing, for a set and for the cards of a Pokémon or an illustrator. */
import type { TcgdexCardFull, TcgdexVariantDetailed, TcgdexVariants } from "./types";
import type { AggregatedCard } from "./services/CollectionService";
import { langLabel } from "./language";
import { resolveVariant, variantOptions } from "./variants";

/** One collectible printing of a card (a master-set slot). */
export interface SlotVariant {
	/** Stored variant value, same as in the table key (`id:variant`). */
	value: string;
	label: string;
	/** Per-unit price, when it was loaded. */
	price?: number;
}

/** A card with every printing it has. */
export interface CardSlots {
	id: string;
	localId: string;
	name: string;
	image?: string;
	variants: SlotVariant[];
	/** Printings without pricing, used to map owned variant text to slots. */
	detailed?: TcgdexVariantDetailed[];
	flags?: TcgdexVariants;
	/** The card's details could not be loaded (variants are a guess). */
	failed?: boolean;
}

export interface MissingItem {
	card: CardSlots;
	variant: SlotVariant;
}

export interface CompletionPart {
	owned: number;
	total: number;
	missing: MissingItem[];
	/** Σ price of the missing items that have a price. */
	cost: number;
	/** Missing items without a known price. */
	unpriced: number;
}

/** Owned rows by card id and slot value (or custom variant text). */
export type OwnedSlots = Map<string, Map<string, AggregatedCard[]>>;

/** Collector numbers in natural order. */
export const byNumber = (a: string, b: string): number =>
	a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/** The printings of a card from TCGdex. */
export function slotsOf(card: TcgdexCardFull): CardSlots {
	return {
		id: card.id,
		localId: String(card.localId ?? ""),
		name: card.name,
		image: card.image,
		variants: variantOptions(card).map(({ value, label }) => ({ value, label })),
		detailed: card.variants_detailed
			?.filter((d) => d?.type)
			.map(({ type, subtype, stamp, size }) => ({ type, subtype, stamp, size })),
		flags: card.variants,
	};
}

/** `slots` with the price that `priceFor` has for each printing. */
export function withPrices<T extends CardSlots>(slots: T, priceFor: (variant: string) => number | undefined): T {
	return { ...slots, variants: slots.variants.map((v) => ({ ...v, price: priceFor(v.value) })) };
}

/** Join cards with the owned rows (keys `id:variant`). */
export function ownedSlots(cards: CardSlots[], owned: AggregatedCard[]): OwnedSlots {
	const byId = new Map(cards.map((c) => [c.id, c]));
	const have: OwnedSlots = new Map();
	for (const row of owned) {
		const card = byId.get(row.id);
		if (!card || row.quantity <= 0) continue;
		const slots = have.get(row.id) ?? new Map<string, AggregatedCard[]>();
		have.set(row.id, slots);
		const value = slotValue(card, row.variant);
		slots.set(value, [...(slots.get(value) ?? []), row]);
	}
	return have;
}

/** Counts every card once, owned in any variant. */
export function countCards(cards: CardSlots[], have: OwnedSlots): CompletionPart {
	const part = emptyPart();
	for (const card of cards) {
		part.total++;
		if (have.has(card.id)) part.owned++;
		else addMissing(part, card, cheapest(card.variants));
	}
	return part;
}

/** Counts every card × variant pair. */
export function countPrintings(cards: CardSlots[], have: OwnedSlots): CompletionPart {
	const part = emptyPart();
	for (const card of cards) {
		for (const variant of card.variants) {
			part.total++;
			if (have.get(card.id)?.has(variant.value)) part.owned++;
			else addMissing(part, card, variant);
		}
	}
	return part;
}

/** The cheapest priced variant (cheapest way to own a card), else the first. */
export function cheapest(variants: SlotVariant[]): SlotVariant {
	let best: SlotVariant | undefined;
	for (const v of variants) {
		if (typeof v.price !== "number") continue;
		if (!best || (best.price as number) > v.price) best = v;
	}
	return best ?? variants[0];
}

/** Language labels of owned cards that count for a block in `lang`, or null for all of them. */
export function countedLanguages(languages: string[] | "any" | undefined, lang: string): string[] | null {
	if (languages === "any") return null;
	return [...new Set((languages ?? [lang]).map((l) => langLabel(l, "")))];
}

/** The rows in one of the languages from {@link countedLanguages}. */
export function inLanguages(rows: AggregatedCard[], labels: string[] | null): AggregatedCard[] {
	return labels ? rows.filter((r) => labels.includes(langLabel(r.language, ""))) : rows;
}

/** Map an owned variant ("Reverse Holo", "reverse", "holo-…") to a slot value. */
function slotValue(card: CardSlots, variant: string): string {
	const v = variant.trim();
	const lc = v.toLowerCase();
	const direct = card.variants.find((s) => s.value === lc || s.label.toLowerCase() === lc);
	if (direct) return direct.value;
	return resolveVariant(
		{ id: card.id, name: card.name, variants: card.flags, variants_detailed: card.detailed },
		v
	);
}

function emptyPart(): CompletionPart {
	return { owned: 0, total: 0, missing: [], cost: 0, unpriced: 0 };
}

function addMissing(part: CompletionPart, card: CardSlots, variant: SlotVariant): void {
	part.missing.push({ card, variant });
	if (typeof variant.price === "number") part.cost += variant.price;
	else part.unpriced++;
}
