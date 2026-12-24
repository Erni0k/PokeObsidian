/** The Pokémon or illustrator whose cards a `pokemon-collect` block shows. */
import { CardSlots, OwnedSlots, SlotVariant, cheapest } from "./completion";
import type { AggregatedCard } from "./services/CollectionService";

export interface Subject {
	kind: "pokemon" | "illustrator";
	/** A name, or the Pokédex number of a Pokémon. */
	text: string;
}

/** A card with the set it is shown under. */
export interface SubjectCard extends CardSlots {
	setId: string;
	setName: string;
}

/** A name on the cards of one Pokémon, and how many cards have it. */
export interface PokemonName {
	name: string;
	dexId: number;
	cards: number;
}

/** "cards" counts a card in any variant, "master" every variant. */
export type CollectMode = "cards" | "master";
export type CollectFilter = "all" | "missing" | "owned";

/** What one tile shows: a card, or in "master" mode one printing of it. */
export interface SubjectTile {
	card: SubjectCard;
	/** The printing; in "cards" mode the cheapest one. */
	variant: SlotVariant;
	/** Your rows of it; none if it is missing. */
	owned: AggregatedCard[];
}

const normal = (text: string): string => text.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ");

/** The longest part of `text` without an apostrophe. TCGdex tells "’" from "'", and phones type the one it rarely has. */
export function searchable(text: string): string {
	const parts = normal(text).split("'").map((part) => part.trim());
	return parts.reduce((longest, part) => (part.length > longest.length ? part : longest));
}

export function sameText(a: string, b: string): boolean {
	return normal(a) === normal(b);
}

/** The plain name of a Pokémon: of the names on its cards, the one that is part of most of them ("Greninja", not "Greninja ex"). */
export function plainName(names: PokemonName[]): string {
	const cardsWith = (name: string): number => names.reduce((sum, n) => sum + (n.name.includes(name) ? n.cards : 0), 0);
	return names
		.map(({ name }) => ({ name, cards: cardsWith(name) }))
		.sort((a, b) => b.cards - a.cards || a.name.length - b.name.length)[0].name;
}

function byPokemon(names: PokemonName[]): Map<number, PokemonName[]> {
	const pokemon = new Map<number, PokemonName[]>();
	for (const n of names) pokemon.set(n.dexId, [...(pokemon.get(n.dexId) ?? []), n]);
	return pokemon;
}

/** `text` as it is written in `name`, if it is there as whole words: "Ogerpon" in "Teal Mask Ogerpon ex". */
function wordsIn(name: string, text: string): string | undefined {
	const words = normal(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’]").replace(/ /g, "\\s+");
	return name.match(new RegExp(`(?:^|[^\\p{L}\\p{N}])(${words})(?![\\p{L}\\p{N}])`, "iu"))?.[1];
}

export interface FoundPokemon {
	dexId: number;
	name: string;
	/** The part of the name that was asked for, if no card has just that name. */
	part?: string;
}

/**
 * The Pokémon that `text` names: the one with exactly that name on a card
 * ("Mew", not Mewtwo), else every one with it as part of a name.
 */
export function pokemonNamed(names: PokemonName[], text: string): FoundPokemon[] {
	const exact = names.filter((n) => sameText(n.name, text)).sort((a, b) => b.cards - a.cards);
	if (exact.length) return [exact[0]];
	const partly = names.filter((n) => wordsIn(n.name, text));
	return [...byPokemon(partly)].map(([dexId, own]) => ({ dexId, name: plainName(own), part: wordsIn(own[0].name, text) }));
}

/** Pokémon with `text` in one of their names, those that start with it first. */
export function suggestPokemon(names: PokemonName[], text: string): FoundPokemon[] {
	const query = normal(text);
	const starts = (name: string): number => Number(normal(name).startsWith(query));
	return [...byPokemon(names)]
		.filter(([, own]) => own.some((n) => normal(n.name).includes(query)))
		.map(([dexId, own]) => ({ dexId, name: plainName(own) }))
		.sort((a, b) => starts(b.name) - starts(a.name) || a.dexId - b.dexId);
}

/**
 * Illustrators with `text` in their name. TCGdex has a few broken names,
 * recognizable by their quotation marks, and some twice in a different case.
 */
export function suggestIllustrators(names: string[], text: string): string[] {
	const query = normal(text);
	const found = names.filter((name) => !name.includes('"') && normal(name).includes(query));
	return [...new Map(found.map((name) => [normal(name), name])).values()];
}

/** A tile for every card, or in "master" mode for every printing. */
export function subjectTiles(cards: SubjectCard[], have: OwnedSlots, mode: CollectMode): SubjectTile[] {
	return cards.flatMap((card) => {
		const slots = have.get(card.id);
		if (mode === "cards") {
			return [{ card, variant: cheapest(card.variants), owned: [...(slots?.values() ?? [])].flat() }];
		}
		return card.variants.map((variant) => ({ card, variant, owned: slots?.get(variant.value) ?? [] }));
	});
}

export function filterTiles(tiles: SubjectTile[], filter: CollectFilter): SubjectTile[] {
	if (filter === "all") return tiles;
	return tiles.filter((t) => t.owned.length > 0 === (filter === "owned"));
}
