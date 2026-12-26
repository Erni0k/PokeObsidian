import { requestUrl, RequestUrlParam, RequestUrlResponse } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type {
	TcgdexCardBrief,
	TcgdexCardFull,
	TcgdexGameCard,
	TcgdexSetBrief,
	TcgdexSetFull,
} from "../types";
import {
	cardmarketSearchUrl,
	cardmarketSingleUrl,
	isLatinName,
} from "../cardmarket";
import type { SetIndexEntry } from "./SetIndexService";
import { englishDetail } from "../variantNames";

const BASE_URL = "https://api.tcgdex.net/v2";

/** The fields of {@link TcgdexGameCard}. */
const GAME_FIELDS =
	"id name image category legal{standard} set{id} dexId hp types stage evolveFrom retreat energyType effect abilities{name effect} attacks{name cost damage effect}";

/** Options for a cached request. */
interface GetOptions {
	/** Skip the fresh cache and hit the network. */
	force?: boolean;
	/** Freshness window override, in hours. */
	ttlHours?: number;
	/** Return null instead of stale cache on network failure. */
	noStale?: boolean;
}

export interface CardSearchQuery {
	name?: string;
	number?: string;
	set?: string;
}

/** Filter of {@link ApiService.getGameCards}. A text matches anywhere in the field, after "eq:" exactly. */
export type GameCardFilter = { id: string } | { name: string } | { dexId: number };

/** Result of resolving a "set code + number" lookup. */
export interface CodeLookupResult {
	/** Resolved set id, if the code was recognized. */
	setId?: string;
	/** Set display name (for messages). */
	setName?: string;
	/** First matching card brief (convenience for single-card callers). */
	brief?: TcgdexCardBrief;
	/** Every card with that number, from each set that has the code. */
	cards: TcgdexCardBrief[];
}

/** Whether a row's id is one TCGdex knows, not one made up for a manual or unrecognised card. */
export function isTcgdexId(id: string): boolean {
	return !!id && !id.startsWith("manual-") && !id.includes("|");
}

/** Whether an English card is from TCG Pocket, another game. Only its set ids start with a capital ("A1", "P-A"). */
export function isPocketId(id: string): boolean {
	return /^[A-Z]/.test(id);
}

/** Languages with set and card ids of their own. Those ids start with a capital as well, but none is from TCG Pocket. */
const OWN_SETS = new Set(["ja", "ko", "zh-cn", "zh-tw", "id", "th"]);

/** Whether a language shares its set and card ids with English. */
export function hasEnglishIds(lang: string): boolean {
	return !OWN_SETS.has(lang);
}

/** `cards` in the language `lang` without those of TCG Pocket. */
export function withoutPocket<T extends { id: string }>(cards: T[], lang: string): T[] {
	return hasEnglishIds(lang) ? cards.filter((c) => !isPocketId(c.id)) : cards;
}

/** Compare collector numbers leniently ("062" == "62", "SWSH084" == "swsh84"). */
export function sameNumber(localId: string | undefined, num: string): boolean {
	if (!localId) return false;
	const plain = (n: string): string => n.toUpperCase().replace(/^([A-Z]*)0+(?=.)/, "$1");
	return plain(String(localId)) === plain(num);
}

/**
 * The cards in a GraphQL response, without repeats. TCGdex answers 200 even
 * when a query fails: then a list is null. A card it can't return is null.
 */
function gameCardsIn(json: unknown): TcgdexGameCard[] | null {
	const { data } = json as { data?: Record<string, (TcgdexGameCard | null)[] | null> | null };
	const lists = Object.values(data ?? {});
	if (!lists.length || lists.includes(null)) return null;
	const cards = lists.flatMap((list) => list ?? []).filter((c): c is TcgdexGameCard => !!c);
	return [...new Map(cards.map((c) => [c.id, c])).values()];
}

/**
 * Thin TCGdex client built on Obsidian's `requestUrl` so it works on both
 * desktop and mobile (bypasses CORS). All responses are cached through
 * {@link CacheService} with a TTL; on network failure we fall back to stale
 * cache so the plugin degrades gracefully offline.
 */
export class ApiService {
	private plugin: PokemonCollectionPlugin;
	/** Set ids whose English layer is being fetched or has no English set. */
	private enPending = new Set<string>();
	/** Requests in flight, by cache key. */
	private running = new Map<string, Promise<unknown>>();

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	private get lang(): string {
		return this.plugin.settings.preferredLanguage || "en";
	}

	/** Base image URL → a concrete PNG url at the requested quality. */
	imageUrl(base: string | undefined, quality: "high" | "low" = "high"): string | undefined {
		if (!base) return undefined;
		return `${base}/${quality}.png`;
	}

	/** Set symbol/logo base → concrete PNG url. */
	assetUrl(base: string | undefined): string | undefined {
		if (!base) return undefined;
		return `${base}.png`;
	}

	/** tcgdex.dev card page for a card id. */
	cardPageUrl(id: string): string {
		return `https://www.tcgdex.dev/en/cards/${id}`;
	}

	/**
	 * Search cards by any combination of name / number / set.
	 * Returns up to `limit` briefs, filtered client-side for fields the list
	 * endpoint cannot filter on.
	 */
	async searchCards(
		query: CardSearchQuery,
		lang?: string,
		limit = 60
	): Promise<TcgdexCardBrief[]> {
		const name = query.name?.trim();
		const number = query.number?.trim();
		const set = query.set?.trim();

		let briefs: TcgdexCardBrief[];

		if (set) {
			// Resolve the set, then list its cards and filter locally.
			briefs = await this.cardsInSet(set, lang);
			if (name) {
				const lc = name.toLowerCase();
				briefs = briefs.filter((c) => c.name?.toLowerCase().includes(lc));
			}
		} else if (name) {
			const path = `/cards?name=${encodeURIComponent(name)}`;
			briefs = (await this.get<TcgdexCardBrief[]>(path, lang)) ?? [];
		} else if (number) {
			// Number-only search: too broad to fetch all cards; require a name/set.
			return [];
		} else {
			return [];
		}

		if (number) {
			briefs = briefs.filter((c) => sameNumber(c.localId, number));
		}

		return briefs.slice(0, limit);
	}

	/**
	 * Full card details for a single id. TCGdex matches ids case-insensitively,
	 * so asking English for a Japanese id ("SV10-021", Heat Rotom) returns a
	 * different English card ("sv10-021", Smoliv). Only an exact id match is
	 * accepted, so localized ids never pick up another language's card.
	 */
	async getCard(
		id: string,
		lang?: string,
		opts: { force?: boolean } = {}
	): Promise<TcgdexCardFull | null> {
		const path = `/cards/${encodeURIComponent(id)}`;
		const card = await this.get<TcgdexCardFull>(path, lang, { force: opts.force });
		if (!card || card.id !== id) return null;
		return { ...card, variants_detailed: card.variants_detailed?.filter((d) => d?.type).map(englishDetail) };
	}

	/**
	 * Resolve a set code + collector number to card briefs. The code may be a
	 * short code ("DRI", or a localized one like FR "RVD") or a raw set id
	 * ("sv10"). `deep` allows lazily building the set index to resolve an
	 * unknown code (network-heavy); it searches the requested language first,
	 * then English, since short codes are sometimes localized.
	 */
	async findCardByCodeNumber(
		code: string,
		num: string,
		lang?: string,
		deep = false
	): Promise<CodeLookupResult> {
		const l = lang || this.lang;
		const results: CodeLookupResult[] = [];
		for (const setId of await this.setIdsForCode(code, l, deep)) {
			results.push(await this.findCardsInSet(setId, num, l));
		}
		const hits = results.filter((r) => r.cards.length);
		if (!hits.length) return results[0] ?? { cards: [] };
		return { ...hits[0], cards: hits.flatMap((r) => r.cards) };
	}

	/** Cards with that number in the other sets that share this set's short code. */
	async findSameCodeCards(setId: string, num: string, lang: string): Promise<TcgdexCardBrief[]> {
		const code = await this.setAbbreviation(setId, lang);
		if (!code) return [];
		const others = (await this.setIdsForCode(code, lang, false)).filter((id) => id !== setId);
		const found = await Promise.all(others.map((id) => this.findCardsInSet(id, num, lang)));
		return found.flatMap((r) => r.cards);
	}

	/** Map a short code or raw set id to a set id (the main set's, for a shared code), or undefined if unknown. */
	async resolveSetCode(
		code: string,
		lang: string,
		deep: boolean
	): Promise<string | undefined> {
		return (await this.setIdsForCode(code, lang, deep))[0];
	}

	/** Every set a short code stands for, main set first; one for a raw set id. */
	private async setIdsForCode(code: string, lang: string, deep: boolean): Promise<string[]> {
		const found = await this.anySetWithCode(code, lang, deep);
		if (!found) return [];
		const index = this.plugin.setIndex;
		if (!index.findSetIdsByCode(code, lang).includes(found)) return [found];
		// The other sets with this code may not be loaded, so their code isn't known yet.
		await this.getSets(lang);
		for (const id of index.unloadedRelatives(found, lang)) await this.getSet(id, lang);
		return index.findSetIdsByCode(code, lang);
	}

	private async anySetWithCode(
		code: string,
		lang: string,
		deep: boolean
	): Promise<string | undefined> {
		const index = this.plugin.setIndex;
		const known = index.findSetIdByCode(code, lang);
		if (known) return known;

		// Raw set ids are lowercase and usually contain a digit ("sv10",
		// "swsh12.5"); verify by fetching rather than trusting the shape.
		const lc = code.toLowerCase();
		if (/\d/.test(code) || code === lc) {
			const maybe = await this.getSet(lc, lang);
			if (maybe?.cards?.length) return maybe.id;
		}

		if (!deep) return undefined;
		const found = await index.resolveCode(code, lang);
		if (found || lang === "en") return found;
		return await index.resolveCode(code, "en");
	}

	/**
	 * Languages other than `lang` in which a set code exists, for a helpful
	 * "unknown set" message (set ids differ per language: Japanese "SV7" is
	 * not an English set). Checks the local index, then — for id-like codes —
	 * the English and Japanese APIs.
	 */
	async findSetElsewhere(
		code: string,
		lang: string
	): Promise<{ lang: string; id: string; name: string }[]> {
		const found = new Map<string, { lang: string; id: string; name: string }>();
		for (const hit of this.plugin.setIndex.findCodeInOtherLanguages(code, lang)) {
			found.set(hit.lang, { lang: hit.lang, id: hit.entry.id, name: hit.entry.name });
		}
		const lc = code.trim().toLowerCase();
		if (/\d/.test(lc)) {
			for (const l of ["en", "ja"]) {
				if (l === lang || found.has(l)) continue;
				const set = await this.getSet(lc, l);
				if (set?.cards?.length && set.id.toLowerCase() === lc) {
					found.set(l, { lang: l, id: set.id, name: set.name });
				}
			}
		}
		return [...found.values()];
	}

	/**
	 * For an unpadded set id that doesn't exist ("sv7"), the zero-padded one
	 * that does in `lang` ("sv07", Stellar Crown), if any.
	 */
	async paddedSetId(
		code: string,
		lang: string
	): Promise<{ id: string; name: string } | undefined> {
		const m = code.trim().match(/^([a-z]+)(\d)$/i);
		if (!m) return undefined;
		const candidate = `${m[1].toLowerCase()}0${m[2]}`;
		const set = await this.getSet(candidate, lang);
		return set?.cards?.length && set.id.toLowerCase() === candidate
			? { id: set.id, name: set.name }
			: undefined;
	}

	/**
	 * Cards in a set with the given collector number. Matches the set's card
	 * list leniently ("62" == "062"); if that yields nothing, tries the card id
	 * directly ("{setId}-{localId}", as typed and TCGdex-padded to 3 digits).
	 */
	async findCardsInSet(
		setId: string,
		num: string,
		lang?: string
	): Promise<CodeLookupResult> {
		const set = await this.getSet(setId, lang);
		let cards = set?.cards?.filter((c) => sameNumber(c.localId, num)) ?? [];

		if (!cards.length) {
			for (const local of this.localIdCandidates(num)) {
				const full = await this.getCard(`${setId}-${local}`, lang);
				if (full) {
					cards = [
						{
							id: full.id,
							localId: full.localId,
							name: full.name,
							image: full.image,
						},
					];
					break;
				}
			}
		}
		return {
			setId,
			setName: set?.name,
			brief: cards[0],
			cards,
		};
	}

	/** Plausible TCGdex localIds for a typed number ("21" → "21", "021"). */
	private localIdCandidates(num: string): string[] {
		const raw = num.trim();
		const out = [raw];
		const m = raw.match(/^([A-Za-z]*)(\d+)([A-Za-z]?)$/);
		if (m) {
			const [, pre, digits, suf] = m;
			const stripped = digits.replace(/^0+(?=\d)/, "");
			out.push(`${pre}${stripped.padStart(3, "0")}${suf}`);
			out.push(`${pre}${stripped}${suf}`);
			if (pre) out.push(`${pre.toUpperCase()}${stripped.padStart(2, "0")}${suf}`);
		}
		return [...new Set(out)];
	}

	/**
	 * Full set details (includes the Cardmarket abbreviation), recorded into
	 * the set index. For a non-English set, the English layer is filled in the
	 * background (once per set), since Cardmarket links need English names.
	 */
	async getSet(id: string, lang?: string): Promise<TcgdexSetFull | null> {
		const l = lang || this.lang;
		const path = `/sets/${encodeURIComponent(id)}`;
		const set = await this.get<TcgdexSetFull>(path, l);
		if (set) {
			this.plugin.setIndex?.noteFull(l, set);
			if (l !== "en") this.fillEnglishLayer(set.id);
		}
		return set;
	}

	/** Fetch the English variant of a set into the index, if not known yet. */
	private fillEnglishLayer(setId: string): void {
		const index = this.plugin.setIndex;
		if (!index || index.hasFull("en", setId) || this.enPending.has(setId)) {
			return;
		}
		// Stays in the set when there is no English set (e.g. Japanese-only),
		// so we don't retry it on every lookup this session.
		this.enPending.add(setId);
		void this.getSet(setId, "en")
			.then((en) => {
				// Exact id only: "SV10" (ja) resolves to EN "sv10", another set.
				if (en?.id === setId) this.enPending.delete(setId);
			})
			.catch(() => undefined);
	}

	/**
	 * The full set list for a language, recorded into the set index. Uses its
	 * own (shorter) TTL so newly released sets appear without a manual refresh.
	 */
	async getSets(lang?: string, force = false): Promise<TcgdexSetBrief[]> {
		const list =
			(await this.get<TcgdexSetBrief[]>("/sets", lang, {
				force,
				ttlHours: this.plugin.settings.setsListTtlHours,
			})) ?? [];
		if (list.length) {
			const added = this.plugin.setIndex?.noteBriefs(lang || this.lang, list);
			// A TTL-expired reload can surface new releases: announce them here
			// too, since a later "Refresh Pokémon sets" would see them as known.
			if (added?.length) this.plugin.setIndex.announceNew(lang || this.lang, added);
		}
		return list;
	}

	/**
	 * Force a fresh /sets download; null when the network is unavailable (no
	 * stale fallback, so callers can tell "offline" from "nothing new").
	 */
	async fetchSetsFresh(lang?: string): Promise<TcgdexSetBrief[] | null> {
		const list = await this.get<TcgdexSetBrief[]>("/sets", lang, {
			force: true,
			noStale: true,
		});
		if (list?.length) this.plugin.setIndex?.noteBriefs(lang || this.lang, list);
		return list;
	}

	// --- set index (local, works offline) -------------------------------------

	/**
	 * Map a set short code (e.g. "DRI", case-insensitive) to a set id using
	 * the local index only: searches `lang`, then English.
	 */
	abbreviationToSetId(code: string, lang?: string): string | undefined {
		return this.plugin.setIndex.findSetIdByCode(code, lang);
	}

	/** Every indexed set for a language (id, name, codes, card counts). */
	getSetIndex(lang?: string): SetIndexEntry[] {
		return this.plugin.setIndex.allSets(lang);
	}

	/** English set name for a set id (for Cardmarket links), if indexed. */
	getSetNameEn(setId: string): string | undefined {
		return this.plugin.setIndex.getNameEn(setId);
	}

	/** The set id embedded in a card id ("sv10-021" → "sv10", "30th-c-028" → "30th-c"). */
	setIdFromCardId(cardId: string): string {
		const i = cardId.lastIndexOf("-");
		return i > 0 ? cardId.slice(0, i) : cardId;
	}

	/** The set's short code, with the set's name when other sets have that code too. */
	async setLabel(setId: string, lang: string): Promise<string | undefined> {
		const code = await this.setAbbreviation(setId, lang);
		if (!code || (await this.setIdsForCode(code, lang, false)).length < 2) return code;
		const set = await this.getSet(setId, lang);
		return set ? `${code}, ${set.name}` : code;
	}

	/** The set's short code (abbreviation.official, e.g. "DRI"), if known. */
	async setAbbreviation(
		setId: string,
		lang?: string
	): Promise<string | undefined> {
		const set = await this.getSet(setId, lang);
		return set?.abbreviation?.official;
	}

	/**
	 * Best Cardmarket single-card URL for a card, always built from English
	 * data (Cardmarket uses English set + card names):
	 * `/Singles/{EN set}/{EN name}-{ABBR}{Number}`.
	 *
	 * For a non-English card the English printing is looked up by the same id
	 * (exact match only — see {@link getCard}). If there is none (a
	 * Japanese-only release), falls back to a Cardmarket search by the card's
	 * English name (derived from its Pokédex number), or no link at all when
	 * no English name can be found. Never slugs a localized name.
	 */
	async cardmarketUrlForCard(
		card: TcgdexCardFull,
		lang?: string
	): Promise<string | undefined> {
		const l = lang || this.lang;
		const en = l === "en" ? card : await this.englishPrinting(card);

		if (!en?.set?.name || !isLatinName(en.set.name) || !isLatinName(en.name)) {
			const name = en?.name ?? (await this.englishNameFor(card));
			return name && isLatinName(name) ? cardmarketSearchUrl(name) : undefined;
		}

		let code: string | undefined;
		const setId = en.set.id;
		if (setId) {
			const set = await this.getSet(setId, "en");
			const abbr = set?.abbreviation?.official;
			const num = this.cardmarketNumber(en.localId);
			if (abbr && num) code = `${abbr}${num}`;
		}
		return cardmarketSingleUrl(en.set.name, en.name, code);
	}

	/** The English printing of a localized card (same id), if it exists. */
	private async englishPrinting(
		card: TcgdexCardFull
	): Promise<TcgdexCardFull | null> {
		const en = await this.getCard(card.id, "en");
		if (!en) return null;
		// Same id but a different Pokémon would mean a different card.
		const a = card.dexId ?? [];
		const b = en.dexId ?? [];
		if (a.length && b.length && !a.some((d) => b.includes(d))) return null;
		return en;
	}

	/**
	 * English name for a card with no English printing, from its Pokédex
	 * number(s): the most common English card name for that Pokémon, plus a
	 * Latin mechanic suffix from the original name ("リザードンex" → "Charizard
	 * ex", tag teams joined with " & "). Undefined for trainers/energy.
	 */
	async englishNameFor(card: TcgdexCardFull): Promise<string | undefined> {
		const dex = card.dexId ?? [];
		if (!dex.length) return undefined;
		const species: string[] = [];
		for (const n of dex) {
			const list = await this.get<TcgdexCardBrief[]>(
				`/cards?dexId=eq:${encodeURIComponent(String(n))}`,
				"en"
			);
			const counts = new Map<string, number>();
			for (const c of list ?? []) {
				if (c.name) counts.set(c.name, (counts.get(c.name) ?? 0) + 1);
			}
			let best: string | undefined;
			for (const [name, count] of counts) {
				const cur = best ? counts.get(best) ?? 0 : -1;
				if (count > cur || (count === cur && best && name.length < best.length)) {
					best = name;
				}
			}
			if (!best) return undefined;
			species.push(best);
		}
		const suffix = card.name.match(
			/(?:^|[^\p{Script=Latin}])((?:ex|EX|GX|V|VMAX|VSTAR|V-UNION|BREAK|LV\.X|Prime|LEGEND|δ|☆))\s*$/u
		)?.[1];
		const base = species.join(" & ");
		return suffix ? `${base} ${suffix}` : base;
	}

	/** Format a card's local id the way Cardmarket does (zero-pad numeric to 3). */
	private cardmarketNumber(localId?: string): string {
		if (localId === undefined || localId === null) return "";
		const s = String(localId);
		return /^\d+$/.test(s) ? s.padStart(3, "0") : s.toUpperCase();
	}

	/** Search sets by name (for the set filter dropdown / autocomplete). */
	async searchSets(name: string, lang?: string): Promise<TcgdexSetBrief[]> {
		const all = await this.getSets(lang);
		const lc = name.trim().toLowerCase();
		if (!lc) return all;
		return all.filter((s) => s.name?.toLowerCase().includes(lc));
	}

	private async cardsInSet(
		setQuery: string,
		lang?: string
	): Promise<TcgdexCardBrief[]> {
		// Try direct set id first, then fall back to a name search.
		const direct = await this.getSet(setQuery, lang);
		if (direct?.cards?.length) return direct.cards;

		const matches = await this.searchSets(setQuery, lang);
		if (!matches.length) return [];
		return (await this.getSet(matches[0].id, lang))?.cards ?? [];
	}

	/**
	 * Cards matching any of `filters`, with everything that matters in play;
	 * null when they are neither cached nor reachable. Only GraphQL returns full
	 * cards in a list.
	 */
	getGameCards(filters: GameCardFilter[], lang: string): Promise<TcgdexGameCard[] | null> {
		const params = filters.map((_, i) => `$f${i}:CardsFilters`).join(",");
		const lists = filters
			.map((_, i) => `c${i}:cards(filters:$f${i}) @locale(lang:$lang){${GAME_FIELDS}}`)
			.join(" ");
		const variables = { lang, ...Object.fromEntries(filters.map((f, i) => [`f${i}`, f])) };
		return this.graphql(`query($lang:String!,${params}){${lists}}`, variables, gameCardsIn);
	}

	/** Every illustrator with cards in a language, as TCGdex spells them; null when they are neither cached nor reachable. */
	getIllustrators(lang: string): Promise<string[] | null> {
		return this.get<string[]>("/illustrators", lang);
	}

	/**
	 * Cached GraphQL query. `read` takes what to cache out of the response;
	 * TCGdex answers 200 even when a query fails, so it returns null then.
	 */
	graphql<T>(query: string, variables: Record<string, unknown>, read: (json: unknown) => T | null): Promise<T | null> {
		const body = JSON.stringify({ query, variables });
		return this.request(
			`graphql:${body}`,
			{ url: `${BASE_URL}/graphql`, method: "POST", contentType: "application/json", body },
			read
		);
	}

	/** Cached GET of a REST path. */
	private get<T>(path: string, lang?: string, opts: GetOptions = {}): Promise<T | null> {
		const key = `${lang || this.lang}${path}`;
		return this.request(key, { url: `${BASE_URL}/${key}`, method: "GET" }, (json) => json as T, opts);
	}

	/**
	 * Cached request. Returns fresh cache when available, otherwise fetches; on
	 * network error falls back to stale cache (offline support). `read` takes
	 * the data to cache out of the response, null if the response has none.
	 */
	private async request<T>(
		cacheKey: string,
		req: RequestUrlParam,
		read: (json: unknown) => T | null,
		opts: GetOptions = {}
	): Promise<T | null> {
		const stale = (): T | null =>
			opts.noStale ? null : this.plugin.cache.getStale<T>(cacheKey) ?? null;
		if (!opts.force) {
			const fresh = this.plugin.cache.getFresh<T>(cacheKey, opts.ttlHours);
			if (fresh !== undefined) return fresh;
		}

		// Several blocks can need the same data at once.
		let running = this.running.get(cacheKey) as Promise<T | null> | undefined;
		if (!running) {
			running = this.fetch(cacheKey, req, read).finally(() => this.running.delete(cacheKey));
			this.running.set(cacheKey, running);
		}
		return (await running) ?? stale();
	}

	/** Ask the network and cache the answer; null when there is none. */
	private async fetch<T>(cacheKey: string, req: RequestUrlParam, read: (json: unknown) => T | null): Promise<T | null> {
		try {
			const res: RequestUrlResponse = await requestUrl({
				...req,
				headers: { Accept: "application/json" },
				throw: false,
			});
			// Non-2xx (e.g. 404 for an unknown id) is an expected answer, not an error.
			if (res.status < 200 || res.status >= 300) return null;
			const data = read(res.json);
			if (data !== null) await this.plugin.cache.put(cacheKey, data);
			return data;
		} catch (err) {
			console.error(`[pokemon-collection] network error for ${req.url}`, err);
			return null;
		}
	}
}
