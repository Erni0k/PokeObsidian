import { MarkdownRenderChild } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import {
	CompletionPart,
	countCards,
	countedLanguages,
	countPrintings,
	inLanguages,
	OwnedSlots,
	ownedSlots,
	SlotVariant,
} from "../completion";
import { formatMoney } from "../currency";
import { langLabel } from "../language";
import type { ListType } from "../services/CollectionService";
import { PriceLookup } from "../services/PriceLookup";
import { SubjectCollection, UNAVAILABLE, unknownText } from "../services/SubjectService";
import { SUPPORTED_LANGUAGES } from "../settings";
import { CollectFilter, CollectMode, filterTiles, Subject, SubjectCard, SubjectTile, subjectTiles } from "../subject";
import { addToWishlist } from "./addToWishlist";
import { CardHistoryModal } from "./CardHistory";
import { cardCaption, cardImage, copiesBadge } from "./cardTile";
import { parseLanguages, progressRow, toggle } from "./completionControls";
import { cards, onClickOnce } from "./deckControls";
import { hint } from "./deckRenderer";
import { Drawing } from "./Drawing";
import { BATCH, drawInBatches } from "./drawInBatches";
import { NoteChanges } from "./NoteChanges";

/** Parsed ```pokemon-collect block. `lang`, `mode` and `languages` work like in a pokemon-set block. */
export interface CollectBlockConfig {
	subject?: Subject;
	lang?: string;
	mode?: CollectMode;
	languages?: string[] | "any";
}

export function parseCollectBlock(source: string): CollectBlockConfig {
	const cfg: CollectBlockConfig = {};
	for (const line of source.split(/\r?\n/)) {
		const m = line.trim().match(/^([\wé]+)\s*:\s*(.+)$/);
		if (!m) continue;
		const key = m[1].toLowerCase().replace("é", "e");
		const value = m[2].trim();
		if (key === "pokemon" || key === "illustrator") cfg.subject = { kind: key, text: value };
		else if (key === "lang" || key === "language") cfg.lang = value.toLowerCase();
		else if (key === "mode" && /^(cards|master)$/i.test(value)) cfg.mode = value.toLowerCase() as CollectMode;
		else if (key === "languages" || key === "owned") cfg.languages = parseLanguages(value);
	}
	return cfg;
}

/** "Missing 12 cards", with the cost of `looked`: the same count of just the cards whose prices were looked up. */
export function missingText({ missing }: CompletionPart, looked: CompletionPart, mode: CollectMode, currency: string): string {
	if (!missing.length) return mode === "master" ? "Master collection complete!" : "Collection complete!";
	const what = mode === "master" ? `${missing.length} printing${missing.length === 1 ? "" : "s"}` : cards(missing.length);
	const known = looked.missing.length;
	if (!known) return `Missing ${what}`;

	const cost = formatMoney(looked.cost, currency);
	const without = looked.unpriced ? ` (+${looked.unpriced} without a price)` : "";
	if (known < missing.length) return `Missing ${what} · ${cost} for ${known} of them${without}`;
	return looked.unpriced < known ? `Missing ${what} · Cost to complete: ${cost}${without}` : `Missing ${what} · No prices found`;
}

const FILTERS: Record<CollectFilter, string> = { all: "All", missing: "Missing", owned: "Owned" };

/**
 * ```pokemon-collect: every card of a Pokémon or an illustrator, owned and
 * missing. The list takes one request and is cached. Prices take one request
 * per card, so they are only loaded when asked for.
 */
export class CollectBlock extends MarkdownRenderChild {
	private plugin: PokemonCollectionPlugin;
	private cfg: CollectBlockConfig;
	private lang: string;
	/** Languages of the cards that count as owned, null for all. */
	private labels: string[] | null;
	private mode: CollectMode;
	private filter: CollectFilter = "all";
	private collection: SubjectCollection | undefined;
	private owned: OwnedSlots = new Map();
	private wished: OwnedSlots = new Map();
	private prices: PriceLookup;
	private drawing: Drawing;
	/** Tiles drawn so far, so that a redraw doesn't move the page. */
	private drawn = 0;
	private stopDrawing: () => void = () => undefined;
	private showProgress: () => void = () => undefined;
	private closed = false;
	private summaryEl!: HTMLElement;
	private pricesEl!: HTMLElement;
	private listEl!: HTMLElement;

	constructor(plugin: PokemonCollectionPlugin, containerEl: HTMLElement, source: string) {
		super(containerEl);
		this.plugin = plugin;
		this.cfg = parseCollectBlock(source);
		this.lang = this.cfg.lang || plugin.settings.preferredLanguage || "en";
		this.labels = countedLanguages(this.cfg.languages, this.lang);
		this.mode = this.cfg.mode ?? "cards";
		this.prices = new PriceLookup(plugin, this.lang);
		this.drawing = this.addChild(new Drawing(containerEl, (wanted) => this.drawFrom(wanted)));
		this.addChild(new NoteChanges(plugin, () => void this.render()));
	}

	onunload(): void {
		this.closed = true;
		this.prices.stop();
		this.stopDrawing();
	}

	render(): Promise<void> {
		return this.drawing.redraw();
	}

	private async drawFrom(wanted: () => boolean): Promise<void> {
		this.containerEl.addClass("pokemon-set-block", "pokemon-collect");
		const collection = (this.collection ??= await this.findCards());
		if (!collection || !wanted()) return;

		const rows = await this.plugin.collection.scan(["collection", "wishlist"]);
		if (!wanted()) return;
		// Cards are put on the wishlist in the block's language, also when that doesn't count as owned.
		const wishedLabels = this.labels && [...this.labels, langLabel(this.lang, "")];
		const rowsIn = (list: ListType, langs: string[] | null): OwnedSlots =>
			ownedSlots(collection.cards, inLanguages(rows.filter((r) => r.list === list), langs));
		this.owned = rowsIn("collection", this.labels);
		this.wished = rowsIn("wishlist", wishedLabels);
		this.keepFocus(() => this.drawAll(collection));
	}

	/** Look the cards up. Says why if there are none to show. */
	private async findCards(): Promise<SubjectCollection | undefined> {
		const { subject } = this.cfg;
		if (!subject) {
			this.message("Name a Pokémon or an illustrator in the block, e.g. “pokemon: Pikachu” or “illustrator: Mitsuhiro Arita”.");
			return undefined;
		}
		if (!SUPPORTED_LANGUAGES.some((l) => l === this.lang)) {
			this.message(`Unknown language “${this.lang}”. Use one of: ${SUPPORTED_LANGUAGES.join(", ")}.`);
			return undefined;
		}
		this.message(`Loading the cards of ${subject.text}…`);
		const result = await this.plugin.subjects.load(subject, this.lang);
		if (result.status === "unavailable") throw new Error(UNAVAILABLE);
		if (result.status === "unknown") {
			const kind = subject.kind === "pokemon" ? "Pokémon" : "illustrator";
			this.message(`${unknownText(kind, subject.text, this.lang, result.similar)}.`);
			return undefined;
		}
		if (!result.cards.length) {
			this.message(`TCGdex has no ${this.lang.toUpperCase()} cards of ${result.title}.`);
			return undefined;
		}
		return result;
	}

	private message(text: string): void {
		this.containerEl.empty();
		hint(this.containerEl, text);
	}

	/** Run `draw`, which replaces controls, and put the focus on the one that is now in the place of the focused one. */
	private keepFocus(draw: () => void): void {
		const root = this.containerEl;
		const focused = root.doc.activeElement;
		const part = Array.from(root.children).findIndex((el) => el.contains(focused));
		const controls = (): HTMLElement[] => Array.from(root.children[part]?.querySelectorAll<HTMLElement>("button, [tabindex]") ?? []);
		const at = controls().findIndex((el) => el === focused);
		draw();
		if (at >= 0) (controls()[at] ?? this.summaryEl).focus({ preventScroll: true });
	}

	/** Draw everything at once, so that the page doesn't jump when a note changes. */
	private drawAll(collection: SubjectCollection): void {
		const root = this.containerEl;
		this.stopDrawing();
		root.empty();

		const head = root.createDiv({ cls: "pokemon-set-title" });
		head.createEl("h3", { text: collection.title });
		const details = [collection.number, this.lang.toUpperCase(), `counting ${this.labels?.join(", ") ?? "all languages"}`];
		head.createSpan({ cls: "pokemon-set-meta", text: details.filter(Boolean).join(" · ") });
		const bars = root.createDiv({ cls: "pokemon-set-bars" });
		progressRow(bars, "Cards", countCards(collection.cards, this.owned));
		progressRow(bars, "Master", countPrintings(collection.cards, this.owned));

		const bar = root.createDiv({ cls: "pokemon-set-toolbar" });
		toggle<CollectMode>(bar, { cards: "Cards", master: "Master" }, this.mode, (mode) => {
			this.mode = mode;
			this.drawn = 0;
			this.drawResult(collection);
		});
		toggle<CollectFilter>(bar, FILTERS, this.filter, (filter) => {
			this.filter = filter;
			this.drawn = 0;
			this.drawResult(collection);
		});
		this.summaryEl = root.createDiv({ cls: "pokemon-set-summary", attr: { tabindex: "-1", role: "status" } });
		this.pricesEl = root.createDiv({ cls: "pokemon-collect-prices" });
		this.listEl = root.createDiv({ cls: "pokemon-collect-list" });
		this.drawResult(collection);
	}

	/** Draw what depends on the mode, the filter and the prices. */
	private drawResult(collection: SubjectCollection): void {
		const { prices, mode } = this;
		const count = mode === "master" ? countPrintings : countCards;
		const slots = prices.withPrices(collection.cards);
		const part = count(slots, this.owned);
		const looked = count(slots.filter(({ id }) => prices.has(id)), this.owned);
		this.summaryEl.setText(missingText(part, looked, mode, this.plugin.price.currency));

		const ids = new Set(part.missing.map(({ card }) => card.id).filter((id) => !prices.has(id)));
		this.drawPrices([...ids], collection);
		this.drawList(subjectTiles(slots, this.owned, mode));
	}

	/** The button that looks up the prices of the cards `ids`, or how far that is. */
	private drawPrices(ids: string[], collection: SubjectCollection): void {
		const { prices, pricesEl: root } = this;
		root.empty();
		if (prices.progress) {
			this.drawProgress(root, prices.progress);
			return;
		}
		if (!ids.length) return;
		root.createEl("button", { text: "Load prices" }).onclick = async () => {
			const lookup = prices.start(ids, () => this.showProgress());
			this.keepFocus(() => this.drawPrices(ids, collection));
			await lookup;
			if (!this.closed) this.keepFocus(() => this.drawResult(collection));
		};
		const text = prices.failed
			? `Some prices could not be loaded. ${cards(ids.length)} left; check your connection or try again later.`
			: `Looks up ${cards(ids.length)} one by one, which can take a while.`;
		root.createSpan({ cls: "pokemon-collection-hint", text });
	}

	/** Drawn once and then only updated, as a click on a button that is replaced meanwhile is lost. */
	private drawProgress(root: HTMLElement, progress: { done: number; total: number }): void {
		const label = root.createSpan({ cls: "pokemon-collection-hint" });
		const bar = root.createEl("progress", { attr: { "aria-label": "Loading prices" } });
		bar.max = progress.total;
		root.createEl("button", { text: "Stop" }).onclick = () => this.prices.stop();
		this.showProgress = () => {
			label.setText(`Loading prices ${progress.done}/${progress.total}…`);
			bar.value = progress.done;
		};
		this.showProgress();
	}

	private drawList(all: SubjectTile[]): void {
		this.stopDrawing();
		this.listEl.empty();
		const tiles = filterTiles(all, this.filter);
		if (!tiles.length) {
			hint(this.listEl, this.filter === "owned" ? "You don't own any of these cards yet." : "No cards missing.");
			return;
		}
		let grid = this.listEl;
		const drawTile = (i: number): void => {
			const { setId, setName } = tiles[i].card;
			if (tiles[i - 1]?.card.setId !== setId) {
				const inSet = all.filter((t) => t.card.setId === setId);
				const heading = this.listEl.createEl("h4", { cls: "pokemon-collect-set", text: setName });
				heading.createSpan({ cls: "pokemon-set-meta", text: `${filterTiles(inSet, "owned").length}/${inSet.length}` });
				grid = this.listEl.createDiv({ cls: "pokemon-gallery-grid" });
			}
			if (tiles[i].owned.length) this.ownedTile(grid, tiles[i]);
			else this.missingTile(grid, tiles[i]);
			this.drawn = i + 1;
		};
		this.stopDrawing = drawInBatches(this.listEl, tiles.length, Math.max(this.drawn, BATCH), drawTile);
	}

	private ownedTile(grid: HTMLElement, { card, owned }: SubjectTile): void {
		const main = [...owned].sort((a, b) => b.unitPrice - a.unitPrice)[0];
		const tile = grid.createDiv({ cls: "pokemon-gallery-tile" });
		const copies = owned.reduce((sum, row) => sum + row.quantity, 0);
		const label = `Price history of ${card.name}${copies > 1 ? `, ${copies} copies` : ""}`;
		const image = tile.createEl("button", { cls: "pokemon-gallery-img", attr: { "aria-label": label } });
		image.onclick = () => new CardHistoryModal(this.plugin, main.printingKey).open();
		cardImage(this.plugin, image, card.image ?? main.image, card.name);
		copiesBadge(image, copies);
		const labelOf = (value: string): string => card.variants.find((v) => v.value === value)?.label ?? value;
		const variants = [...new Set(owned.map((row) => labelOf(row.variant)))].join(", ");
		const caption = cardCaption(tile, card.name, `#${card.localId} · ${variants}`, variants);
		caption.createDiv({ cls: "pokemon-gallery-price", text: main.unitPrice ? formatMoney(main.unitPrice, main.currency) : "No price" });
	}

	private missingTile(grid: HTMLElement, { card, variant }: SubjectTile): void {
		// Without a price any variant will do, so none is named.
		const named = this.mode === "master" || variant.price !== undefined;
		const tile = grid.createDiv({ cls: "pokemon-gallery-tile is-missing" });
		cardImage(this.plugin, tile.createDiv({ cls: "pokemon-gallery-img" }), card.image, card.name);
		const caption = cardCaption(tile, card.name, named ? `#${card.localId} · ${variant.label}` : `#${card.localId}`);
		if (this.prices.has(card.id)) {
			const text = variant.price === undefined ? "No price" : formatMoney(variant.price, this.plugin.price.currency);
			caption.createDiv({ cls: "pokemon-gallery-price", text });
		}
		this.drawWish(tile.createDiv({ cls: "pokemon-collect-wish" }), card, named ? variant : undefined);
	}

	/** Whether a card is on a wishlist, or a button that adds it there: in `variant`, or in its usual one. */
	private drawWish(root: HTMLElement, card: SubjectCard, variant: SlotVariant | undefined): void {
		root.empty();
		const wished = this.wished.get(card.id);
		if (this.mode === "master" && variant ? wished?.has(variant.value) : wished) {
			root.createDiv({ cls: "pokemon-gallery-meta", text: "On your wishlist", attr: { tabindex: "-1" } });
			return;
		}
		const label = ["Add to wishlist:", card.name, `#${card.localId}`, variant?.label].filter(Boolean).join(" ");
		const button = root.createEl("button", { text: "Add to wishlist", attr: { "aria-label": label } });
		onClickOnce(button, () =>
			addToWishlist(this.plugin, { id: card.id, name: card.name, lang: this.lang, variant: variant?.value }, (added) => {
				this.wished.set(card.id, new Map([...(this.wished.get(card.id) ?? []), [added, []]]));
				this.keepFocus(() => this.drawWish(root, card, variant));
			})
		);
	}
}
