import type { TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { TcgdexCardFull, TcgdexSetRef } from "../types";
import { byNumber, slotsOf } from "../completion";
import { blockNote, safeNoteName } from "../notes";
import {
	FoundPokemon,
	plainName,
	PokemonName,
	pokemonNamed,
	sameText,
	searchable,
	Subject,
	SubjectCard,
	suggestIllustrators,
	suggestPokemon,
} from "../subject";
import { englishDetail } from "../variantNames";
import { hasEnglishIds, withoutPocket } from "./ApiService";

const CARDS_QUERY = `query($lang:String!,$setLang:String!,$filter:CardsFilters!){
cards(filters:$filter) @locale(lang:$lang){id localId name image illustrator dexId set{id name} variants{normal reverse holo firstEdition wPromo} variants_detailed{type subtype size stamp}}
sets @locale(lang:$setLang){id releaseDate}
}`;
const NAMES_QUERY = "query($lang:String!,$name:String!){cards(filters:{name:$name}) @locale(lang:$lang){name dexId}}";
/** Letters of a name that suggestions are looked up by; the rest is matched here, without another request. */
const SUGGEST_BY = 2;
const MAX_SUGGESTIONS = 20;
/** Names offered instead of an unknown one. */
const MAX_SIMILAR = 5;

/** What went wrong when there is neither a cached answer nor a new one. */
export const UNAVAILABLE = "TCGdex could not be reached. Check your connection";

/** A card of a {@link Subject}, with what is needed to match, sort and count it. */
type ListedCard = TcgdexCardFull & {
	set: TcgdexSetRef;
	illustrator?: string;
	/** Release date of the set, "2025-05-30". */
	released?: string;
};

/** The cards of a Pokémon or an illustrator, from the newest set to the oldest. */
export interface SubjectCollection {
	status: "found";
	/** The plain name of the Pokémon, or the illustrator's. */
	title: string;
	/** "#25", for a Pokémon. */
	number?: string;
	cards: SubjectCard[];
}

/** TCGdex has no such Pokémon or illustrator. */
interface UnknownSubject {
	status: "unknown";
	/** Names it may stand for. */
	similar: string[];
}

type SubjectResult =
	| SubjectCollection
	| UnknownSubject
	/** Neither cached nor reachable. */
	| { status: "unavailable" };

/** What to say about an unknown name; `kind` is what it was looked up as. */
export function unknownText(kind: string, text: string, lang: string, similar: string[]): string {
	const help = similar.length ? `Similar names: ${similar.join(", ")}` : "Check the spelling";
	return `TCGdex has no ${kind} “${text}” (${lang.toUpperCase()}). ${help}`;
}

/** The cards in a GraphQL response, with undefined for null as in the rest of the plugin. Leaves out what isn't used, since a list can have 1800 cards. */
function listedCardsIn(json: unknown): ListedCard[] | null {
	const { data } = json as {
		data?: { cards: (ListedCard | null)[] | null; sets: ({ id: string; releaseDate: string | null } | null)[] | null } | null;
	};
	if (!data?.cards) return null;
	const released = new Map(data.sets?.map((s) => [s?.id, s?.releaseDate]));
	return data.cards.flatMap((c) => {
		if (!c) return [];
		return {
			id: c.id,
			localId: c.localId,
			name: c.name,
			image: c.image ?? undefined,
			illustrator: c.illustrator ?? undefined,
			dexId: c.dexId ?? undefined,
			set: c.set,
			released: released.get(c.set.id) ?? undefined,
			variants: c.variants ?? undefined,
			variants_detailed: c.variants_detailed
				?.filter((d) => d?.type)
				.map((d) => englishDetail({ type: d.type, subtype: d.subtype ?? undefined, stamp: d.stamp ?? undefined, size: d.size ?? undefined })),
		};
	});
}

/** The number is null for a few Japanese cards with a broken one, such as 384.1. */
type NamedCard = { name: string; dexId?: (number | null)[] | null } | null;

function pokemonNamesIn(json: unknown): PokemonName[] | null {
	const { data } = json as { data?: { cards: NamedCard[] | null } | null };
	return data?.cards ? countNames(data.cards) : null;
}

/** Names of cards with one Pokémon; one with several doesn't tell whose name is whose. */
function countNames(cards: NamedCard[]): PokemonName[] {
	const names = new Map<string, PokemonName>();
	for (const card of cards) {
		if (card?.dexId?.length !== 1) continue;
		const [dexId] = card.dexId;
		if (!dexId) continue;
		const key = `${dexId} ${card.name}`;
		const name = names.get(key) ?? { name: card.name, dexId, cards: 0 };
		name.cards++;
		names.set(key, name);
	}
	return [...names.values()];
}

/** Finds every card of a Pokémon or an illustrator, for the `pokemon-collect` block. */
export class SubjectService {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** The cards of `subject` in a language, in one request once its name is known. */
	load({ kind, text }: Subject, lang: string): Promise<SubjectResult> {
		return kind === "pokemon" ? this.loadPokemon(text, lang) : this.loadIllustrator(text, lang);
	}

	private async loadPokemon(text: string, lang: string): Promise<SubjectResult> {
		const isNumber = /^\d{1,4}$/.test(text);
		const found: FoundPokemon[] | null = isNumber ? [{ dexId: Number(text), name: "" }] : await this.findPokemon(text, lang);
		if (!found) return { status: "unavailable" };
		if (found.length !== 1) return { status: "unknown", similar: found.map((p) => p.name).slice(0, MAX_SIMILAR) };
		const [{ dexId, name, part }] = found;
		const cards = await this.listCards({ dexId }, lang);
		if (!cards) return { status: "unavailable" };
		const names = countNames(cards);
		const title = part ?? (names.length ? plainName(names) : name);
		if (!title) return { status: "unknown", similar: [] };
		return { status: "found", title, number: `#${dexId}`, cards: this.newestFirst(cards) };
	}

	private async loadIllustrator(text: string, lang: string): Promise<SubjectResult> {
		const names = await this.plugin.api.getIllustrators(lang);
		if (!names) return { status: "unavailable" };
		const name = names.find((n) => sameText(n, text));
		if (!name) return { status: "unknown", similar: suggestIllustrators(names, text).slice(0, MAX_SIMILAR) };
		// The filter also finds longer names, "Anderson J" for "Anderson".
		const cards = await this.listCards({ illustrator: name }, lang);
		if (!cards) return { status: "unavailable" };
		return { status: "found", title: name, cards: this.newestFirst(cards.filter((c) => sameText(c.illustrator ?? "", name))) };
	}

	/** English names work in every language. */
	private async findPokemon(text: string, lang: string): Promise<FoundPokemon[] | null> {
		const query = searchable(text);
		if (query.length < SUGGEST_BY) return [];
		for (const l of new Set([lang, "en"])) {
			const names = await this.pokemonNames(query, l);
			if (!names) return null;
			const found = pokemonNamed(names, text);
			if (found.length) return found;
		}
		return [];
	}

	private pokemonNames(name: string, lang: string): Promise<PokemonName[] | null> {
		return this.plugin.api.graphql(NAMES_QUERY, { lang, name }, pokemonNamesIn);
	}

	private async listCards(filter: { dexId: number } | { illustrator: string }, lang: string): Promise<ListedCard[] | null> {
		// Some translated set lists lack sets that do have cards.
		const setLang = hasEnglishIds(lang) ? "en" : lang;
		const cards = await this.plugin.api.graphql(CARDS_QUERY, { lang, setLang, filter }, listedCardsIn);
		return cards && withoutPocket(cards, lang);
	}

	private newestFirst(cards: ListedCard[]): SubjectCard[] {
		return [...cards]
			.sort(
				(a, b) =>
					(b.released ?? "").localeCompare(a.released ?? "") ||
					a.set.id.localeCompare(b.set.id) ||
					byNumber(a.localId ?? "", b.localId ?? "")
			)
			.map((card) => ({ ...slotsOf(card), setId: card.set.id, setName: card.set.name }));
	}

	/** Pokémon, then illustrators, with `text` in their name. */
	async suggest(text: string, lang: string): Promise<{ subject: Subject; detail: string }[]> {
		const query = searchable(text);
		if (query.length < SUGGEST_BY) return [];
		const prefix = query.slice(0, SUGGEST_BY);
		const [illustrators, ...names] = await Promise.all([
			this.plugin.api.getIllustrators(lang),
			...[...new Set([lang, "en"])].map((l) => this.pokemonNames(prefix, l)),
		]);
		const pokemon = names.map((n) => suggestPokemon(n ?? [], text)).find((found) => found.length) ?? [];
		return [
			...pokemon.map(({ dexId, name }) => ({ subject: { kind: "pokemon" as const, text: name }, detail: `Pokémon #${dexId}` })),
			...suggestIllustrators(illustrators ?? [], text).map((name) => ({
				subject: { kind: "illustrator" as const, text: name },
				detail: "Illustrator",
			})),
		].slice(0, MAX_SUGGESTIONS);
	}

	/**
	 * The note that shows a Pokémon or an illustrator, in the Collections
	 * folder; created if there is none. A bare name is looked up as both. Throws
	 * when there is no such subject.
	 */
	async noteFor(named: Subject | string, lang: string): Promise<TFile> {
		const { app, settings } = this.plugin;
		const { kind, title } = await this.identify(named, lang);
		const translated = lang !== (settings.preferredLanguage || "en");
		const name = safeNoteName(translated ? `${title} (${lang.toUpperCase()})` : title);
		const path = [settings.collectionFolder.trim(), "Collections", `${name}.md`].filter(Boolean).join("/");
		const lines = [`${kind}: ${title}`, ...(translated ? [`lang: ${lang}`] : [])];
		return blockNote(app.vault, path, title, "pokemon-collect", lines);
	}

	private async identify(named: Subject | string, lang: string): Promise<{ kind: Subject["kind"]; title: string }> {
		const subjects: Subject[] =
			typeof named === "string" ? [{ kind: "pokemon", text: named }, { kind: "illustrator", text: named }] : [named];
		const similar: string[] = [];
		for (const subject of subjects) {
			const result = await this.load(subject, lang);
			if (result.status === "found") return { kind: subject.kind, title: result.title };
			if (result.status === "unavailable") throw new Error(UNAVAILABLE);
			similar.push(...result.similar);
		}
		throw new Error(unknownText("Pokémon or illustrator", subjects[0].text, lang, similar));
	}
}
