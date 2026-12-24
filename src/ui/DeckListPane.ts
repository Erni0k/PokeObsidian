import { Component } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { Deck, deckWarnings, MissingPrices, reservedNote } from "../deck";
import { mapParallel } from "../parallel";
import { DeckPlace, DECKS_AT_ONCE, ListedDeck } from "../services/DeckLibrary";
import { CreateDeckModal } from "./CreateDeckModal";
import { DeckDrawing } from "./DeckDrawing";
import { builtCheckbox, openNote } from "./deckControls";
import { deckStatus, hint, renderOwned } from "./deckRenderer";

/** A deck in the list. */
interface DeckRow {
	/** The deck as last read. */
	deck: ListedDeck;
	el: HTMLElement;
	built: HTMLInputElement;
	/** How much of the deck you own. */
	result: HTMLElement;
}

/** Every deck in the collection folder: what you own of it, what is missing and what that costs. */
export class DeckListPane extends Component {
	private plugin: PokemonCollectionPlugin;
	private containerEl: HTMLElement;
	private onEdit: (deck: DeckPlace) => void;
	private listEl!: HTMLElement;
	private messageEl!: HTMLElement;
	/** Kept between refreshes, so that a click or the focus isn't lost to one. */
	private rows = new Map<string, DeckRow>();

	constructor(plugin: PokemonCollectionPlugin, containerEl: HTMLElement, onEdit: (deck: DeckPlace) => void) {
		super();
		this.plugin = plugin;
		this.containerEl = containerEl;
		this.onEdit = onEdit;
	}

	onload(): void {
		const create = this.containerEl.createEl("button", { cls: "mod-cta", text: "Create deck" });
		create.onclick = () => new CreateDeckModal(this.plugin, (file) => this.onEdit({ file, index: 0 })).open();
		this.messageEl = this.containerEl.createDiv();
		hint(this.messageEl, "Loading decks…");
		this.listEl = this.containerEl.createDiv({ attr: { role: "list" } });
		void this.addChild(new DeckDrawing(this.plugin, this.messageEl, (wanted) => this.draw(wanted))).redraw();
	}

	private async draw(wanted: () => boolean): Promise<void> {
		const { deckLibrary, decks: service } = this.plugin;
		const decks = await deckLibrary.decks();
		if (!wanted()) return;
		this.messageEl.empty();
		if (!decks.length) {
			hint(
				this.messageEl,
				"No decks yet. Create one here, or add a pokemon-deck block to a note in your collection folder."
			);
		}
		const rows = this.updateRows(decks);

		// The counts of all decks come before the prices, which take longer.
		const counted: { deck: Deck; row: DeckRow }[] = [];
		await mapParallel(decks, DECKS_AT_ONCE, async (listed) => {
			const deck = wanted() ? (await deckLibrary.count(listed))?.deck : null;
			const row = rows.get(listed);
			if (!deck || !row || !wanted()) return;
			this.showResult(row, deck);
			if (deck.missing) counted.push({ deck, row });
		});
		await mapParallel(counted, DECKS_AT_ONCE, async ({ deck, row }) => {
			if (!wanted()) return;
			const prices = await service.priceMissing(deck.cards, wanted);
			if (wanted()) this.showResult(row, deck, prices);
		});
	}

	/** One row for each deck, in order. */
	private updateRows(decks: ListedDeck[]): Map<ListedDeck, DeckRow> {
		const keyOf = ({ index, file }: ListedDeck): string => `${index}:${file.path}`;
		const keys = new Set(decks.map(keyOf));
		for (const [key, row] of this.rows) {
			if (keys.has(key)) continue;
			row.el.remove();
			this.rows.delete(key);
		}
		return new Map(
			decks.map((deck, i) => {
				const row = this.rows.get(keyOf(deck)) ?? this.createRow(deck);
				this.rows.set(keyOf(deck), row);
				row.deck = deck;
				row.built.checked = deck.built;
				const inPlace = this.listEl.children[i];
				if (inPlace !== row.el) this.listEl.insertBefore(row.el, inPlace);
				return [deck, row];
			})
		);
	}

	private createRow(deck: ListedDeck): DeckRow {
		const el = this.listEl.createDiv({ cls: "pokemon-decks-row", attr: { role: "listitem" } });
		const head = el.createDiv({ cls: "pokemon-decks-head" });
		const name = head.createEl("a", { cls: "pokemon-decks-name", text: deck.name, href: "#" });
		name.onclick = (e) => {
			e.preventDefault();
			openNote(this.plugin.app, row.deck.file);
		};
		const built = builtCheckbox(head, this.plugin, deck.name, () => row.deck.file);
		const edit = head.createEl("button", { text: "Edit", attr: { "aria-label": `Edit ${deck.name}` } });
		edit.onclick = () => this.onEdit(row.deck);
		const result = el.createDiv({ cls: "pokemon-deck-summary", text: "Loading…" });
		const row: DeckRow = { deck, el, built, result };
		return row;
	}

	private showResult({ result }: DeckRow, deck: Deck, prices?: MissingPrices): void {
		result.empty();
		if (!deck.total) {
			result.setText(deck.errors.length ? "No card lines that can be read" : "No cards yet");
			return;
		}
		renderOwned(result, deck);
		const skipped = deck.errors.length;
		const texts = [
			deckStatus(deck, prices),
			reservedNote(deck),
			skipped ? `${skipped} line${skipped === 1 ? "" : "s"} not counted.` : "",
			deck.incomplete || deck.uncertain.length ? "Some cards could not be loaded, so the count may be off." : "",
			...deckWarnings(deck),
		];
		for (const text of texts) {
			if (text) result.createDiv({ text });
		}
	}
}
