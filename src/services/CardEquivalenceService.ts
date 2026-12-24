import type PokemonCollectionPlugin from "../main";
import type { TcgdexGameCard } from "../types";
import { basicEnergy, compareCards, englishPrints, gameName } from "../gameText";
import { langLabel } from "../language";
import type { GameCardFilter } from "./ApiService";

/** A print that can stand in for the card in a deck. */
export interface CardVersion {
	id: string;
	setId: string;
	/** "en" covers every language that shares the English ids (DE, FR, ES, IT, PT). */
	lang: "en" | "ja";
	/** Probably the same card, but its text differs or TCGdex lacks part of it on one of them. */
	check: boolean;
}

export type EquivalenceResult =
	| {
			status: "found";
			/** English name, the one the limit of 4 copies counts by. */
			name: string;
			/** Every version, the card itself included. */
			versions: CardVersion[];
			/** False when the Japanese versions could not be loaded. Those of trainers and energy are never looked up. */
			complete: boolean;
	  }
	/** Not a card TCGdex knows, a TCG Pocket card, or a Japanese card with no certain English print. */
	| { status: "unrecognized" }
	/** Neither cached nor reachable. */
	| { status: "unavailable" };

/** Every card of a Pokédex number, in both languages. */
interface SpeciesCards {
	english: TcgdexGameCard[];
	japanese: TcgdexGameCard[];
}

/** Filters that find every English card with the same {@link gameName}. */
function sameNameFilters(card: TcgdexGameCard): GameCardFilter[] {
	const name = gameName(card);
	if (basicEnergy(card)) return [{ name: `eq:${name}` }, { name: `eq:Basic ${name}` }];
	return [...new Set([name, name.replace(/'/g, "’")])].flatMap((n) =>
		card.category === "Trainer" ? [{ name: `eq:${n}` }, { name: `${n} (` }] : [{ name: `eq:${n}` }]
	);
}

/** The Japanese cards that have one of the `english` versions as their English print. */
function japaneseVersions(species: SpeciesCards, english: Map<string, CardVersion>): CardVersion[] {
	const prints = englishPrints(species.japanese, species.english);
	return species.japanese.flatMap((c) => {
		const found = (prints.get(c.id) ?? []).flatMap((print) => english.get(print.id) ?? []);
		return found.length ? [{ id: c.id, setId: c.set.id, lang: "ja", check: found.every((v) => v.check) }] : [];
	});
}

/**
 * Finds the versions of a card that work the same in play, whatever their set,
 * variant, condition or grade. Pokémon are compared by name, HP, type, stage,
 * evolution, abilities, attacks and retreat cost, trainers and special energy
 * by name, basic energy by type.
 */
export class CardEquivalenceService {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** `language` is a TCGdex code or the label in a table row ("ja", "JA"). */
	async versionsOf(id: string, language: string): Promise<EquivalenceResult> {
		const lang = langLabel(language, "EN") === "JA" ? "ja" : "en";
		const found = await this.cards([{ id: `eq:${id}` }], lang);
		if (!found) return { status: "unavailable" };
		if (!found.length) return { status: "unrecognized" };
		return lang === "en" ? this.versionsOfEnglish(found[0]) : this.versionsOfJapanese(found[0]);
	}

	private async versionsOfJapanese(card: TcgdexGameCard): Promise<EquivalenceResult> {
		const dexId = card.dexId?.[0];
		if (!dexId) return { status: "unrecognized" };
		const species = await this.cardsOfSpecies(dexId);
		if (!species) return { status: "unavailable" };
		const english = englishPrints(species.japanese, species.english).get(card.id)?.[0];
		return english ? this.versionsOfEnglish(english) : { status: "unrecognized" };
	}

	private async versionsOfEnglish(card: TcgdexGameCard): Promise<EquivalenceResult> {
		const sameName = await this.cards(sameNameFilters(card), "en");
		if (!sameName) return { status: "unavailable" };
		// The list can be cached from before the card's set was released.
		const candidates = [card, ...sameName.filter((c) => c.id !== card.id)];
		const english = new Map<string, CardVersion>();
		for (const c of candidates) {
			const match = compareCards(card, c);
			if (match !== "different") english.set(c.id, { id: c.id, setId: c.set.id, lang: "en", check: match === "check" });
		}

		// TCGdex can lack the Pokédex number on some prints, as in a new set.
		const dexId = candidates.find((c) => c.dexId?.length)?.dexId?.[0];
		const species = dexId ? await this.cardsOfSpecies(dexId) : { english: [], japanese: [] };
		const japanese = species ? japaneseVersions(species, english) : [];
		return {
			status: "found",
			name: gameName(card),
			versions: [...english.values(), ...japanese],
			complete: !!species,
		};
	}

	private async cardsOfSpecies(dexId: number): Promise<SpeciesCards | null> {
		const [english, japanese] = await Promise.all([this.cards([{ dexId }], "en"), this.cards([{ dexId }], "ja")]);
		return english && japanese && { english, japanese };
	}

	/** Cards without those of TCG Pocket, another game; only its English set ids start with a capital ("A1", "P-A"). */
	private async cards(filters: GameCardFilter[], lang: CardVersion["lang"]): Promise<TcgdexGameCard[] | null> {
		const cards = await this.plugin.api.getGameCards(filters, lang);
		if (!cards || lang !== "en") return cards;
		return cards.filter((c) => !/^[A-Z]/.test(c.set.id));
	}
}
