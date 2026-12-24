import type { TcgdexAbility, TcgdexAttack, TcgdexGameCard } from "./types";

/**
 * How two cards compare in play. "check": nothing says they differ, but the
 * wording does or TCGdex lacks some of the data on one of them.
 */
export type Match = "same" | "check" | "different";

const ENERGY_LETTERS: Record<string, string> = {
	g: "grass",
	r: "fire",
	w: "water",
	l: "lightning",
	p: "psychic",
	f: "fighting",
	d: "darkness",
	m: "metal",
	y: "fairy",
	n: "dragon",
	c: "colorless",
};

/** "Fire Energy" and "Basic Fire Energy" are the same card, under its old and new name. */
const BASIC_ENERGY =
	/^(?:Basic )?((?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy)$/;

/** Text without the differences between prints: case, accents, punctuation, HTML and energy symbols ({R} = Fire). */
function plain(text: string): string {
	return text
		.toLowerCase()
		.replace(/<[^>]*>/g, " ")
		.replace(/[{[]([grwlpfdmync])[}\]]/g, (_, letter: string) => ` ${ENERGY_LETTERS[letter]} `)
		.normalize("NFD")
		.replace(/\p{M}|['’]/gu, "")
		.replace(/[\p{P}\s]+/gu, " ")
		.trim();
}

/** A trainer's name without the person some prints add: "Boss's Orders (Giovanni)". */
const withoutPerson = (name: string): string => name.replace(/ \([^)]*\)$/, "");

/** A card name with energy symbols in words: "Basic {L} Energy" → "Basic Lightning Energy". */
export function withEnergyNames(name: string): string {
	return name.replace(/\{([A-Z])\}/g, (symbol, letter: string) => {
		const energy = ENERGY_LETTERS[letter.toLowerCase()];
		return energy ? energy[0].toUpperCase() + energy.slice(1) : symbol;
	});
}

/** An energy card's name with a symbol for its type, as TCG Live writes it: "Speed Lightning Energy" → "Speed {L} Energy". */
export function withEnergySymbol(name: string): string {
	return name.replace(/(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy)(?= Energy$)/, (type) => {
		const letter = Object.keys(ENERGY_LETTERS).find((l) => ENERGY_LETTERS[l] === type.toLowerCase());
		return `{${letter?.toUpperCase()}}`;
	});
}

/** Whether two spellings name the same card, e.g. "Basic Fire Energy" and "Fire Energy". */
export function sameName(a: string, b: string): boolean {
	const key = (name: string): string => plain(name.match(BASIC_ENERGY)?.[1] ?? withoutPerson(name));
	return key(a) === key(b);
}

/** Attack damage in one spelling: "20×" and "20x", "50−" and "50-". */
function plainDamage(damage: string | null): string {
	return (damage ?? "").normalize("NFKC").toLowerCase().replace(/×/g, "x").replace(/[−–]/g, "-").replace(/\s/g, "");
}

/** The type a basic energy card is for, e.g. "Fire Energy"; undefined for any other card. */
export function basicEnergy(card: TcgdexGameCard): string | undefined {
	// Old sets have special energies named "Darkness Energy" and "Metal Energy".
	return card.category === "Energy" && card.energyType !== "Special" ? card.name.match(BASIC_ENERGY)?.[1] : undefined;
}

/**
 * The name that decides whether cards can be the same: with one kind of
 * apostrophe, and for trainers {@link withoutPerson}. "Charizard ex" and
 * "Charizard EX" are different cards.
 */
export function gameName(card: TcgdexGameCard): string {
	const name = card.name.replace(/’/g, "'").trim();
	return basicEnergy(card) ?? (card.category === "Trainer" ? withoutPerson(name) : name);
}

/** What is compared on a Pokémon besides the wording of its effects; null for what TCGdex has no data for. */
function pokemonFacts(card: TcgdexGameCard): (string | null)[] {
	const attacks = card.attacks ?? [];
	return [
		card.hp,
		card.types,
		card.stage,
		// A Basic Pokémon evolves from nothing, so there is nothing missing.
		card.evolveFrom ? plain(card.evolveFrom) : card.stage === "Basic" ? "" : null,
		card.retreat,
		(card.abilities ?? []).map((a) => plain(a.name ?? "")),
		attacks.length || null,
		...attacks.flatMap((a) => (a ? [plain(a.name), a.cost, plainDamage(a.damage)] : [null, null, null])),
	].map((fact) => (fact === null ? null : JSON.stringify(fact)));
}

function abilitiesAndAttacks(card: TcgdexGameCard): (TcgdexAbility | TcgdexAttack | null)[] {
	return [...(card.abilities ?? []), ...(card.attacks ?? [])];
}

/** The wording of a card's effects. */
function wording(card: TcgdexGameCard): string {
	return [card, ...abilitiesAndAttacks(card)].map((part) => plain(part?.effect ?? "")).join("\n");
}

/** Whether two cards of the same language work the same in play. */
export function compareCards(a: TcgdexGameCard, b: TcgdexGameCard): Match {
	if (a.category !== b.category || gameName(a) !== gameName(b)) return "different";
	const energy = basicEnergy(a);
	if (energy !== basicEnergy(b)) return "different";
	if (energy) return "same";
	let match: Match = wording(a) === wording(b) ? "same" : "check";
	if (a.category !== "Pokemon") return match;
	// TCGdex has no text for some prints, and HP and type alone say too little.
	if (!abilitiesAndAttacks(a).length || !abilitiesAndAttacks(b).length) return a.id === b.id ? "same" : "different";
	const factsB = pokemonFacts(b);
	for (const [i, fact] of pokemonFacts(a).entries()) {
		const other = factsB[i] ?? null;
		if (fact === other) continue;
		if (fact !== null && other !== null) return "different";
		match = "check";
	}
	return match;
}

/** Numbers in an effect. From 10 up they are digits in every language, smaller ones can be words. */
function numbersIn(effect: string | null): string[] {
	const digits = (effect ?? "").normalize("NFKC").replace(/<[^>]*>/g, "").match(/\d{2,}/g);
	return [...new Set(digits)].sort();
}

/**
 * What a Pokémon has in common with its print in another language: Pokédex
 * numbers, HP, types, retreat cost, number of abilities, and for each attack
 * its cost, its damage, whether it has an effect and the numbers in it.
 * Undefined when any of it is missing.
 */
function fingerprint(card: TcgdexGameCard): string | undefined {
	const { dexId, hp, types, retreat, abilities, attacks } = card;
	if (!dexId?.length || !hp || !types || retreat === null || !attacks?.length) return undefined;
	const inPlay = attacks.map(
		(a) => a?.cost?.length && [[...a.cost].sort(), plainDamage(a.damage), !!a.effect?.trim(), numbersIn(a.effect)]
	);
	if (!inPlay.every(Boolean)) return undefined;
	return JSON.stringify([[...dexId].sort((x, y) => x - y), hp, types, retreat, abilities?.length ?? 0, inPlay]);
}

function byFingerprint(cards: TcgdexGameCard[]): Map<string, TcgdexGameCard[]> {
	const groups = new Map<string, TcgdexGameCard[]>();
	for (const card of cards) {
		const print = fingerprint(card);
		if (print) groups.set(print, [...(groups.get(print) ?? []), card]);
	}
	return groups;
}

/**
 * The English prints of each Japanese Pokémon in `japanese`, by its id. Both
 * lists need every card of the Pokémon's Pokédex number, to see when a card
 * could be one of several; such a card is left out, like one with no match.
 */
export function englishPrints(japanese: TcgdexGameCard[], english: TcgdexGameCard[]): Map<string, TcgdexGameCard[]> {
	const prints = new Map<string, TcgdexGameCard[]>();
	const candidates = byFingerprint(english);
	for (const [print, cards] of byFingerprint(japanese)) {
		const matches = candidates.get(print);
		if (!matches) continue;
		const names = new Set(
			cards.map((c) => abilitiesAndAttacks(c).map((a) => a?.name?.replace(/\s/g, "")).join("\n"))
		);
		if (names.size > 1 || matches.some((c) => compareCards(matches[0], c) === "different")) continue;
		for (const card of cards) prints.set(card.id, matches);
	}
	return prints;
}
