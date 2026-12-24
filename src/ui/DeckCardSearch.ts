import type PokemonCollectionPlugin from "../main";
import type { TcgdexCardBrief } from "../types";

/** A search box for cards. A click on a result adds one copy, so several clicks add several. */
export class DeckCardSearch {
	private plugin: PokemonCollectionPlugin;
	private onAdd: (card: TcgdexCardBrief) => Promise<boolean>;
	private inputEl: HTMLInputElement;
	private resultsEl: HTMLElement;
	/** Says how the search or adding a card goes, also to screen readers. */
	private statusEl: HTMLElement;
	private text = "";
	private timer: number | null = null;
	/** Number of the latest search. An older one is dropped when this has moved on. */
	private searches = 0;

	/** `onAdd` resolves to whether the card was added. */
	constructor(plugin: PokemonCollectionPlugin, parent: HTMLElement, onAdd: (card: TcgdexCardBrief) => Promise<boolean>) {
		this.plugin = plugin;
		this.onAdd = onAdd;
		const root = parent.createDiv({ cls: "pokemon-decks-search" });
		const input = (this.inputEl = root.createEl("input", {
			cls: "pokemon-collection-full-width",
			type: "search",
			placeholder: "Add a card: name or TWM 128",
			attr: { "aria-label": "Add a card by its English name, or by set code and number" },
		}));
		input.addEventListener("input", () => {
			this.text = input.value.trim();
			this.cancel();
			this.timer = window.setTimeout(() => void this.search(false), 350);
		});
		input.addEventListener("keydown", (e) => {
			if (e.key !== "Enter" || e.isComposing) return;
			this.cancel();
			void this.search(true);
		});
		this.resultsEl = root.createDiv({ cls: "pokemon-decks-results" });
		// Below the results, so that they stay in place when it changes.
		this.statusEl = root.createDiv({ cls: "pokemon-decks-status", attr: { "aria-live": "polite" } });
	}

	focus(): void {
		this.inputEl.focus();
	}

	/** Stop the search in progress. */
	cancel(): void {
		if (this.timer !== null) window.clearTimeout(this.timer);
		this.timer = null;
		this.searches++;
	}

	private async search(deep: boolean): Promise<void> {
		const search = ++this.searches;
		this.statusEl.empty();
		this.resultsEl.empty();
		if (this.text.length < 2) return;
		this.statusEl.setText("Searching…");
		const cards = await this.plugin.deckEditor.search(this.text, deep);
		if (search !== this.searches) return;
		if (!cards.length) {
			const mayBeCode = !deep && /\d/.test(this.text);
			const tip = mayBeCode ? "Press Enter to search every set code." : "Check the English name and your connection.";
			this.statusEl.setText(`No cards found. ${tip}`);
			return;
		}
		this.statusEl.empty();
		for (const card of cards) this.renderResult(card);
	}

	private renderResult(card: TcgdexCardBrief): void {
		const { api, settings } = this.plugin;
		const row = this.resultsEl.createEl("button", { cls: "pokemon-decks-result" });
		const src = settings.enableImagePreviews ? api.imageUrl(card.image, "low") : undefined;
		if (src) row.createEl("img", { cls: "pokemon-collection-thumb", attr: { src, alt: "", width: "32", loading: "lazy" } });
		const label = row.createDiv();
		label.createDiv({ text: card.name });
		const setId = api.setIdFromCardId(card.id);
		const set = api.getSetIndex("en").find((s) => s.id === setId);
		const print = `${set?.name ?? setId} ${card.localId ?? ""}`;
		label.createDiv({ cls: "pokemon-collection-result-meta", text: print });
		row.onclick = async () => {
			this.statusEl.setText(`Adding ${card.name}…`);
			const added = await this.onAdd(card);
			this.statusEl.setText(added ? `Added ${card.name}, ${print}` : "");
		};
	}
}
