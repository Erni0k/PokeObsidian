import { TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CachedCardMeta, CardKey, CollectionEntry } from "../types";
import { propertiesOf } from "../notes";
import { compareLocations, mergeLocations, placesIn, uniquePlaces } from "../location";
import { rowIdentity } from "../rows";
import type { LoadedDeck } from "../deck";
import { OwnedCopies, TradeCandidate, tradeCandidates } from "../trade";

/**
 * What a note's table means, from its frontmatter `pokemon-list:`.
 * Missing / unknown = "collection" (cards you own).
 */
export type ListType = "collection" | "wishlist" | "trade";

export const LIST_TYPES: ListType[] = ["collection", "wishlist", "trade"];

/** The list type a `pokemon-list:` value names; null for one this version doesn't know. */
function listTypeNamed(value: unknown): ListType | null {
	if (value === undefined || value === null || value === "") return "collection";
	const name = typeof value === "string" ? value.trim().toLowerCase() : "";
	return LIST_TYPES.find((type) => type === name) ?? null;
}

/** One card aggregated across every note of the same list type in scope. */
export interface AggregatedCard {
	key: CardKey;
	/** `id:variant` — key of the meta cache and the price history. */
	printingKey: CardKey;
	id: string;
	name: string;
	setName: string;
	/** Collector number from the table ("021"). */
	number: string;
	variant: string;
	condition: string;
	grade?: string;
	language: string;
	quantity: number;
	unitPrice: number;
	/** Currency of `unitPrice` (the row's own, or the cached market price's). */
	currency: string;
	/** When the market price was last fetched (meta cache), if ever. */
	lastPriceUpdate?: string;
	rarity: string;
	/** Which kind of list the card was found in. */
	list: ListType;
	dateAdded?: string;
	/** Base image URL from the meta cache (without quality/extension). */
	image?: string;
	/** Vault paths of the notes this card appears in. */
	notePaths: string[];
}

/** The parsed table of one note in scope. */
export interface NoteEntries {
	file: TFile;
	list: ListType;
	entries: CollectionEntry[];
}

export interface CollectionStats {
	totalCards: number;
	uniqueCards: number;
	totalValue: number;
	averageValue: number;
	mostExpensive?: AggregatedCard;
	largestSet?: { name: string; count: number };
	setsOwned: number;
	currency: string;
}

/** Count + value of a list (Σ qty, Σ qty × price in the active currency). */
export interface ListTotals {
	cards: number;
	unique: number;
	value: number;
	/** Cards priced in other currencies, per currency (not in `value`). */
	other: Record<string, { cards: number; value: number }>;
}

/**
 * Scans the configured collection folder (or the whole vault when blank),
 * reads each note's Markdown table, and aggregates cards per list type. This
 * is the bridge between "Markdown = truth" and the dashboard / price snapshots.
 */
export class CollectionService {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** Markdown files in scope (respecting the configured folder). */
	getCandidateFiles(): TFile[] {
		const folder = this.plugin.settings.collectionFolder.trim();
		const all = this.plugin.app.vault.getMarkdownFiles();
		if (!folder) return all;
		const prefix = folder.endsWith("/") ? folder : `${folder}/`;
		return all.filter((f) => f.path === folder || f.path.startsWith(prefix));
	}

	/** List type of a note from its frontmatter (default "collection"). */
	listTypeOf(file: TFile): ListType {
		const fm = this.plugin.app.metadataCache.getFileCache(file)?.frontmatter;
		return listTypeNamed(fm?.["pokemon-list"]) ?? "collection";
	}

	/**
	 * Whether `content` is a note of cards you own. Unlike {@link listTypeOf},
	 * it reads the text itself, which the metadata cache can lag behind, and an
	 * unknown list type or unreadable frontmatter means no.
	 */
	isCollectionNote(content: string): boolean {
		return this.listTypeIn(content) === "collection";
	}

	/** Throws, with the reason, if `content` is not a note of the list type `type`. */
	requireList(content: string, type: ListType): void {
		if (this.listTypeIn(content) !== type) {
			throw new Error(`it is not a ${type} note, check "pokemon-list" in its properties`);
		}
	}

	/** Like {@link listTypeOf}, from the text itself; null for an unknown type or unreadable frontmatter. */
	listTypeIn(content: string): ListType | null {
		const properties = propertiesOf(content);
		return properties && listTypeNamed(properties["pokemon-list"]);
	}

	/** Files that actually contain a collection section. */
	async getCollectionFiles(): Promise<TFile[]> {
		const files: TFile[] = [];
		for (const file of this.getCandidateFiles()) {
			const content = await this.plugin.app.vault.cachedRead(file);
			if (this.plugin.markdown.hasSection(content)) files.push(file);
		}
		return files;
	}

	/** Notes with a table in scope, optionally only of the given list types. */
	async scanNotes(lists?: ListType[]): Promise<NoteEntries[]> {
		const out: NoteEntries[] = [];
		for (const file of this.getCandidateFiles()) {
			const list = this.listTypeOf(file);
			if (lists && !lists.includes(list)) continue;
			const content = await this.plugin.app.vault.cachedRead(file);
			if (!this.plugin.markdown.hasSection(content)) continue;
			out.push({ file, list, entries: this.plugin.markdown.parseEntries(content) });
		}
		return out;
	}

	/**
	 * Aggregate cards across the scope, one item per (list type, row identity):
	 * the same card in a collection and a wishlist stays two separate items.
	 */
	async scan(lists?: ListType[]): Promise<AggregatedCard[]> {
		return this.aggregate(await this.scanNotes(lists));
	}

	/** The cards of a single note (its own list type), aggregated like {@link scan}. */
	async scanFile(file: TFile): Promise<AggregatedCard[]> {
		const content = await this.plugin.app.vault.cachedRead(file);
		if (!this.plugin.markdown.hasSection(content)) return [];
		return this.aggregate([
			{ file, list: this.listTypeOf(file), entries: this.plugin.markdown.parseEntries(content) },
		]);
	}

	/** Aggregate parsed notes, one item per (list type, row identity). */
	aggregate(notes: NoteEntries[]): AggregatedCard[] {
		const byRow = new Map<string, AggregatedCard>();

		for (const { file, list, entries } of notes) {
			for (const e of entries) {
				const printingKey = this.plugin.markdown.printingKey(e);
				const meta = this.plugin.cache.getMeta(printingKey);
				const { value: unit, currency } = this.priceOf(e, meta);
				const agg = `${list}\u0000${rowIdentity(e)}`;
				const existing = byRow.get(agg);
				if (existing) {
					existing.quantity += e.quantity;
					// Prefer a non-zero price if we have one.
					if (!existing.unitPrice && unit) {
						existing.unitPrice = unit;
						existing.currency = currency;
					}
					if (!existing.notePaths.includes(file.path)) {
						existing.notePaths.push(file.path);
					}
				} else {
					byRow.set(agg, {
						key: e.key,
						printingKey,
						id: e.id,
						name: e.name,
						setName: e.setName || meta?.setName || "Unknown",
						number: e.number,
						variant: String(e.variant),
						condition: e.condition,
						grade: e.grade,
						language: e.language,
						quantity: e.quantity,
						unitPrice: unit,
						currency,
						lastPriceUpdate: meta?.lastPriceUpdate,
						rarity: meta?.rarity ?? "Unknown",
						list,
						dateAdded: meta?.dateAdded,
						image: this.plugin.cache.getImage(printingKey, e.language),
						notePaths: [file.path],
					});
				}
			}
		}

		return Array.from(byRow.values());
	}

	/**
	 * Collection cards with Qty > 1 in one language (summed across collection
	 * notes), and how many copies are spare. Of the versions a deck can use,
	 * the cheapest are kept first, those without a price last.
	 */
	async tradeCandidates(decks: LoadedDeck[] = []): Promise<TradeCandidate[]> {
		const price = (c: OwnedCopies): number => (c.unitPrice && this.inActiveCurrency(c) ? c.unitPrice : Number.MAX_VALUE);
		return tradeCandidates(await this.ownedCopies(), decks, (a, b) => price(a) - price(b));
	}

	/** Every place your cards are kept in, for suggestions. */
	async places(): Promise<string[]> {
		const notes = await this.scanNotes(["collection"]);
		const places = notes.flatMap((n) => n.entries).flatMap((e) => placesIn(e.location));
		return uniquePlaces(places).sort(compareLocations);
	}

	private async ownedCopies(): Promise<OwnedCopies[]> {
		const byRow = new Map<string, OwnedCopies>();
		for (const { file, entries } of await this.scanNotes(["collection"])) {
			for (const e of entries) {
				const printingKey = this.plugin.markdown.printingKey(e);
				const meta = this.plugin.cache.getMeta(printingKey);
				const { value: unit, currency } = this.priceOf(e, meta);
				const c = byRow.get(rowIdentity(e));
				if (c) {
					c.owned += e.quantity;
					c.entry = { ...c.entry, location: mergeLocations(c.entry.location, e.location) };
					if (!c.unitPrice && unit) {
						c.unitPrice = unit;
						c.currency = currency;
					}
					if (!c.notePaths.includes(file.path)) c.notePaths.push(file.path);
				} else {
					byRow.set(rowIdentity(e), {
						entry: e,
						owned: e.quantity,
						unitPrice: unit,
						currency,
						image: this.plugin.cache.getImage(printingKey, e.language),
						notePaths: [file.path],
					});
				}
			}
		}
		return [...byRow.values()];
	}

	/**
	 * A row's unit price and its currency: its own table price (currency from
	 * the cell's symbol), else (raw cards only) the cached market price ×
	 * condition multiplier, in the currency it was fetched in. Graded cards
	 * without a manual price count as 0 — they are never auto-priced.
	 */
	private priceOf(
		e: CollectionEntry,
		meta: CachedCardMeta | undefined
	): { value: number; currency: string } {
		const cur = this.plugin.price.currency;
		if (e.price !== undefined) return { value: e.price, currency: e.currency ?? cur };
		const v = this.plugin.price.rowPrice(meta?.marketPrice, e.condition, e.grade);
		return { value: v ?? 0, currency: v !== undefined ? meta?.currency ?? "EUR" : cur };
	}

	/** Whether a card's price can be added to totals in the active currency. */
	inActiveCurrency(c: { unitPrice: number; currency: string }): boolean {
		return !c.unitPrice || c.currency === this.plugin.price.currency;
	}

	/**
	 * Count + value in the active currency. Cards priced in another currency
	 * (before "Update all prices" after a source switch, or manual prices)
	 * are counted but their value is reported apart, never added.
	 */
	totals(cards: AggregatedCard[]): ListTotals {
		let count = 0;
		let value = 0;
		const other: Record<string, { cards: number; value: number }> = {};
		for (const c of cards) {
			count += c.quantity;
			if (this.inActiveCurrency(c)) value += c.quantity * c.unitPrice;
			else {
				const o = (other[c.currency] ??= { cards: 0, value: 0 });
				o.cards += c.quantity;
				o.value += c.quantity * c.unitPrice;
			}
		}
		return { cards: count, unique: cards.length, value, other };
	}

	computeStats(cards: AggregatedCard[]): CollectionStats {
		let totalCards = 0;
		let totalValue = 0;
		let pricedCards = 0;
		let mostExpensive: AggregatedCard | undefined;
		const setCounts = new Map<string, number>();

		for (const c of cards) {
			totalCards += c.quantity;
			if (this.inActiveCurrency(c)) {
				pricedCards += c.quantity;
				totalValue += c.quantity * c.unitPrice;
				if (!mostExpensive || c.unitPrice > mostExpensive.unitPrice) {
					mostExpensive = c;
				}
			}
			setCounts.set(
				c.setName,
				(setCounts.get(c.setName) ?? 0) + c.quantity
			);
		}

		let largestSet: { name: string; count: number } | undefined;
		for (const [name, count] of setCounts) {
			if (!largestSet || count > largestSet.count) {
				largestSet = { name, count };
			}
		}

		return {
			totalCards,
			uniqueCards: cards.length,
			totalValue,
			averageValue: pricedCards ? totalValue / pricedCards : 0,
			mostExpensive,
			largestSet,
			setsOwned: setCounts.size,
			currency: this.plugin.price.currency,
		};
	}
}
