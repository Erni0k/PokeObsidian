/** Which copies in a collection can be traded away without taking a card from a deck. */
import { certainVersions, CopiesInDeck, LoadedDeck, ownedKey, versionKey } from "./deck";
import type { CardVersion } from "./services/CardEquivalenceService";
import { mergeLocations } from "./location";
import { rowIdentity } from "./rows";
import type { CollectionEntry } from "./types";

/** A card you own, summed over the collection notes. */
export interface OwnedCopies {
	/** A representative row (variant, lang, number, price) for the card. */
	entry: CollectionEntry;
	owned: number;
	unitPrice: number;
	currency: string;
	image?: string;
	notePaths: string[];
}

/** A collection card owned more than once: the copies beyond one that no deck needs can be traded. */
export interface TradeCandidate extends OwnedCopies {
	surplus: number;
	/** surplus × unitPrice. */
	value: number;
	/** How many of the kept copies each deck needs. Decks that aren't built can need the same ones. */
	keptFor: CopiesInDeck[];
	/** Decks short of a card that this may be a version of. */
	mayFill: string[];
}

/** Copies of one card, and what decks need of them. */
interface Stack {
	card: OwnedCopies;
	/** Copies that stay in the collection. */
	kept: number;
	keptFor: CopiesInDeck[];
	mayFill: string[];
}

/**
 * The cards owned more than once, most valuable spare copies first. One copy
 * of each stays, and so does every copy `decks` count as owned: built decks
 * each need their own, the others can share what those leave. Of the versions
 * a deck can use, the ones `keepFirst` sorts first are kept.
 */
export function tradeCandidates(
	cards: OwnedCopies[],
	decks: LoadedDeck[],
	keepFirst: (a: OwnedCopies, b: OwnedCopies) => number
): TradeCandidate[] {
	const stacks = cards.map((card): Stack => ({ card, kept: Math.min(card.owned, 1), keptFor: [], mayFill: [] }));
	keepForDecks([...stacks].sort((a, b) => keepFirst(a.card, b.card)), decks);
	return stacks
		.filter(({ card }) => card.owned > 1)
		.map(({ card, kept, keptFor, mayFill }) => {
			const surplus = card.owned - kept;
			return { ...card, surplus, value: surplus * card.unitPrice, keptFor, mayFill: surplus ? mayFill : [] };
		})
		.sort((a, b) => Number(!a.surplus) - Number(!b.surplus) || b.value - a.value);
}

/** The `rows` of a trade note with the `spare` cards added, or brought up to date if they are listed. */
export function tradeRows(rows: CollectionEntry[], spare: TradeCandidate[]): CollectionEntry[] {
	let next = rows.slice();
	for (const { entry, surplus, unitPrice, currency } of spare) {
		const update = { quantity: surplus, ...(unitPrice ? { price: unitPrice, currency } : {}) };
		const listed = next.filter((e) => rowIdentity(e) === rowIdentity(entry));
		if (!listed.length) {
			next.push({ ...entry, ...update });
			continue;
		}
		// The surplus covers every row of the card, so one row has to hold it all.
		const same = listed.filter((e) => e.number === listed[0].number);
		const location = mergeLocations(...same.map((e) => e.location)) ?? entry.location;
		next = next
			.filter((e) => e === same[0] || !same.includes(e))
			.map((e) => (e === same[0] ? { ...e, ...update, location } : e));
	}
	return next;
}

/**
 * Raise what is kept of `stacks`, the first ones first, to what the decks need.
 * With only the kept copies left, `countDeck` has to count as many for each deck.
 */
function keepForDecks(stacks: Stack[], decks: LoadedDeck[]): void {
	const byVersion = new Map<string, Stack[]>();
	for (const stack of stacks) {
		const key = ownedKey(stack.card.entry);
		byVersion.set(key, [...(byVersion.get(key) ?? []), stack]);
	}
	const stacksOf = (versions: CardVersion[]): Stack[] =>
		versions.flatMap((v) => byVersion.get(versionKey(v.id, v.lang)) ?? []);
	/** The same, in the order of `stacks`. */
	const sortedStacksOf = (versions: CardVersion[]): Stack[] => {
		const found = new Set(stacksOf(versions));
		return stacks.filter((s) => found.has(s));
	};

	/** Stacks that deck cards with different versions can use. */
	const contested = new Set<Stack>();
	const groups = new Map<Stack, string>();
	for (const card of decks.flatMap((d) => d.contents.cards)) {
		const own = sortedStacksOf(certainVersions(card));
		const group = own.map((s) => stacks.indexOf(s)).join();
		for (const stack of own) {
			if ((groups.get(stack) ?? group) !== group) contested.add(stack);
			groups.set(stack, group);
		}
	}

	/** Copies in built decks. */
	const reserved = new Map<Stack, number>();
	const keepFor = ({ name, contents }: LoadedDeck, used: Map<Stack, number>): void => {
		const byStack = new Map<Stack, number>();
		for (const card of contents.cards) {
			let need = card.need;
			const versions = certainVersions(card);
			// Cards that share only some versions, such as a Japanese one, take them in the order countDeck does.
			const inDeckOrder = stacksOf(versions).some((s) => contested.has(s));
			const own = inDeckOrder ? stacksOf(versions) : sortedStacksOf(versions);
			const all = (s: Stack): number => s.card.owned;
			// Otherwise copies that stay anyway come before spare ones.
			const limits = inDeckOrder ? [all] : [(s: Stack) => s.kept, all];
			for (const limit of limits) {
				for (const stack of own) {
					const before = used.get(stack) ?? 0;
					const copies = Math.min(need, limit(stack) - before);
					if (copies <= 0) continue;
					need -= copies;
					used.set(stack, before + copies);
					stack.kept = Math.max(stack.kept, before + copies);
					byStack.set(stack, (byStack.get(stack) ?? 0) + copies);
				}
			}
			if (!need) continue;
			for (const { mayFill } of stacksOf(card.versions.filter((v) => v.check))) {
				if (!mayFill.includes(name)) mayFill.push(name);
			}
		}
		for (const [stack, quantity] of byStack) stack.keptFor.push({ deck: name, quantity });
	};
	for (const deck of decks.filter((d) => d.built)) keepFor(deck, reserved);
	for (const deck of decks.filter((d) => !d.built)) keepFor(deck, new Map(reserved));
}
