import type PokemonCollectionPlugin from "../main";
import type { TcgdexCardBrief, TcgdexCardFull } from "../types";
import type { AggregatedCard } from "./CollectionService";
import {
	CardSlots,
	CompletionPart,
	countCards,
	countPrintings,
	ownedSlots,
	slotsOf,
	withPrices,
} from "../completion";
import { englishVariant } from "../variantNames";

const FILE = "set-completion.json";
/** Parallel card fetches while loading a set's variants. */
const CONCURRENCY = 6;

/** Cached per-set variant data (expensive to build: one request per card). */
export interface SetSnapshot {
	setId: string;
	lang: string;
	name: string;
	code?: string;
	/** Printed set size (cardCount.official): the regular-set range. */
	official?: number;
	total?: number;
	currency: string;
	/** ISO timestamp of the last full load. */
	fetchedAt: string;
	cards: CardSlots[];
}

export interface LoadProgress {
	done: number;
	total: number;
}

export interface CompletionResult {
	snapshot: SetSnapshot;
	/** Cards numbered ≤ official, owned in any variant. */
	regular: CompletionPart;
	/** Every card × variant pair. */
	master: CompletionPart;
	/** Cards whose variants could not be loaded. */
	failed: number;
}

interface Job {
	promise: Promise<SetSnapshot | null>;
	progress: LoadProgress;
	listeners: Set<(p: LoadProgress) => void>;
}

type Store = Record<string, SetSnapshot>;

/**
 * Set completion tracking. Building a set's slot list needs the full details
 * of every card (variants), so it is loaded once, cached in
 * `set-completion.json`, and only reloaded on request. Ownership is joined
 * live from the Markdown tables via {@link CollectionService.scan}.
 */
export class SetCompletionService {
	private plugin: PokemonCollectionPlugin;
	private store: Store = {};
	private jobs = new Map<string, Job>();
	private dir: string;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
		this.dir = plugin.manifest.dir ?? `${plugin.app.vault.configDir}/plugins/${plugin.manifest.id}`;
	}

	async load(): Promise<void> {
		try {
			const adapter = this.plugin.app.vault.adapter;
			const path = `${this.dir}/${FILE}`;
			if (await adapter.exists(path)) {
				this.store = JSON.parse(await adapter.read(path)) as Store;
				// Sets saved with translated variants have wrong prices: load them again.
				for (const [key, set] of Object.entries(this.store)) {
					if (hasTranslatedVariants(set)) delete this.store[key];
				}
			}
		} catch (err) {
			console.error(`[pokemon-collection] failed reading ${FILE}`, err);
		}
	}

	private key(setId: string, lang: string): string {
		return `${lang}/${setId}`;
	}

	/** Resolve a set code ("DRI", localized "RVD") or id ("sv10") to a set id. */
	async resolveSetId(query: string, lang: string): Promise<string | undefined> {
		const q = query.trim();
		if (!q) return undefined;
		return this.plugin.api.resolveSetCode(q, lang, true);
	}

	/** The cached snapshot for a set, if it was loaded before. */
	getSnapshot(setId: string, lang: string): SetSnapshot | undefined {
		return this.store[this.key(setId, lang)];
	}

	/** Progress of a running load, if any. */
	loading(setId: string, lang: string): LoadProgress | undefined {
		return this.jobs.get(this.key(setId, lang))?.progress;
	}

	/**
	 * Load (or reload) a set's cards and their variants. Concurrent calls for
	 * the same set share one load. `force` bypasses the API cache for cards
	 * (fresh prices).
	 */
	fetchSet(
		setId: string,
		lang: string,
		opts: { force?: boolean; onProgress?: (p: LoadProgress) => void } = {}
	): { promise: Promise<SetSnapshot | null>; unsubscribe: () => void } {
		const key = this.key(setId, lang);
		let job = this.jobs.get(key);
		if (!job) {
			const fresh: Job = {
				progress: { done: 0, total: 0 },
				listeners: new Set(),
				promise: Promise.resolve(null),
			};
			fresh.promise = this.build(setId, lang, !!opts.force, (p) => {
				fresh.progress = p;
				for (const l of fresh.listeners) l(p);
			}).finally(() => this.jobs.delete(key));
			this.jobs.set(key, fresh);
			job = fresh;
		}
		const listener = opts.onProgress;
		if (listener) {
			job.listeners.add(listener);
			listener(job.progress);
		}
		const j = job;
		return {
			promise: job.promise,
			unsubscribe: () => {
				if (listener) j.listeners.delete(listener);
			},
		};
	}

	private async build(
		setId: string,
		lang: string,
		force: boolean,
		progress: (p: LoadProgress) => void
	): Promise<SetSnapshot | null> {
		const api = this.plugin.api;
		const set = await api.getSet(setId, lang);
		const briefs = set?.cards ?? [];
		if (!set || !briefs.length) return null;

		const prev = this.getSnapshot(setId, lang);
		const prevById = new Map(prev?.cards.map((c) => [c.id, c]) ?? []);
		const out = new Array<CardSlots>(briefs.length);
		let done = 0;
		progress({ done, total: briefs.length });

		let next = 0;
		const worker = async (): Promise<void> => {
			while (next < briefs.length) {
				const i = next++;
				const brief = briefs[i];
				let full: TcgdexCardFull | null = null;
				try {
					full = await api.getCard(brief.id, lang, { force });
				} catch (err) {
					console.error(`[pokemon-collection] card ${brief.id}`, err);
				}
				out[i] = full
					? this.slotsFor(brief, full)
					: (prevById.get(brief.id) ?? this.guessSlots(brief));
				done++;
				progress({ done, total: briefs.length });
			}
		};
		await Promise.all(
			Array.from({ length: Math.min(CONCURRENCY, briefs.length) }, worker)
		);

		const snapshot: SetSnapshot = {
			setId: set.id,
			lang,
			name: set.name,
			code: set.abbreviation?.official,
			official: set.cardCount?.official,
			total: set.cardCount?.total ?? briefs.length,
			currency: this.plugin.price.currency,
			fetchedAt: new Date().toISOString(),
			cards: out,
		};
		this.store[this.key(setId, lang)] = snapshot;
		await this.save();
		return snapshot;
	}

	private slotsFor(brief: TcgdexCardBrief, card: TcgdexCardFull): CardSlots {
		const full = { ...card, localId: card.localId ?? brief.localId, name: card.name ?? brief.name, image: card.image ?? brief.image };
		return withPrices(slotsOf(full), (variant) => this.plugin.price.priceFor(card, variant));
	}

	private guessSlots(brief: TcgdexCardBrief): CardSlots {
		return {
			id: brief.id,
			localId: String(brief.localId ?? ""),
			name: brief.name,
			image: brief.image,
			variants: [{ value: "normal", label: "Normal" }],
			failed: true,
		};
	}

	/** Join a snapshot with the owned cards (keys `id:variant`). */
	compute(snapshot: SetSnapshot, owned: AggregatedCard[]): CompletionResult {
		const { cards, official } = snapshot;
		const have = ownedSlots(cards, owned);
		return {
			snapshot,
			regular: countCards(cards.filter((c) => this.isRegular(c, official)), have),
			master: countPrintings(cards, have),
			failed: cards.filter((c) => c.failed).length,
		};
	}

	/** Regular set = numbered cards up to the printed set size. */
	private isRegular(card: CardSlots, official: number | undefined): boolean {
		if (!official) return true;
		if (!/^\d+$/.test(card.localId)) return false;
		return Number.parseInt(card.localId, 10) <= official;
	}

	private async save(): Promise<void> {
		try {
			const adapter = this.plugin.app.vault.adapter;
			if (!(await adapter.exists(this.dir))) await adapter.mkdir(this.dir);
			await adapter.write(`${this.dir}/${FILE}`, JSON.stringify(this.store));
		} catch (err) {
			console.error(`[pokemon-collection] failed writing ${FILE}`, err);
		}
	}
}

function hasTranslatedVariants(set: SetSnapshot): boolean {
	return set.cards.some((c) => c.variants.some((v) => englishVariant(v.value) !== v.value));
}
