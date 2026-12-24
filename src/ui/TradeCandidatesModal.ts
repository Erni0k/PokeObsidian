import { Modal, Setting } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { formatMoney } from "../currency";
import { errorMessages, LoadedDeck } from "../deck";
import { langLabel } from "../language";
import type { TradeCandidate } from "../trade";
import { cards } from "./deckControls";
import { DeckDrawing } from "./DeckDrawing";
import { hint } from "./deckRenderer";

const copies = (n: number, kind = ""): string => `${n} ${kind}cop${n === 1 ? "y" : "ies"}`;

/** Collection cards owned more than once, with the value of the copies that no deck needs. */
export class TradeCandidatesModal extends Modal {
	private plugin: PokemonCollectionPlugin;
	private hasDecks: boolean;
	private onInsert: (candidates: TradeCandidate[]) => void;
	private builtOnly = false;
	private decksEl: HTMLSelectElement | null = null;
	private bodyEl!: HTMLElement;
	private drawing!: DeckDrawing;

	constructor(plugin: PokemonCollectionPlugin, hasDecks: boolean, onInsert: (candidates: TradeCandidate[]) => void) {
		super(plugin.app);
		this.plugin = plugin;
		this.hasDecks = hasDecks;
		this.onInsert = onInsert;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.addClass("pokemon-collection-modal");
		contentEl.createEl("h3", { text: "Trade candidates" });
		if (this.hasDecks) {
			new Setting(contentEl)
				.setName("Keep cards for")
				.setDesc("Copies these decks need are not spare, in any version that works the same.")
				.addDropdown((dd) => {
					this.decksEl = dd.selectEl;
					dd.selectEl.setAttribute("aria-label", "Keep cards for");
					dd.addOptions({ all: "All decks", built: "Built decks only" })
						.setValue(this.builtOnly ? "built" : "all")
						.onChange((value) => {
							this.builtOnly = value === "built";
							void this.drawing.redraw();
						});
				});
		}
		this.bodyEl = contentEl.createDiv();
		this.drawing = new DeckDrawing(this.plugin, this.bodyEl, (wanted) => this.draw(wanted));
		this.drawing.load();
		void this.drawing.redraw();
	}

	private async draw(wanted: () => boolean): Promise<void> {
		const { bodyEl, plugin } = this;
		bodyEl.empty();
		if (this.hasDecks) hint(bodyEl, "Looking up the cards of your decks…");
		const decks = await plugin.deckLibrary.loadDecks(this.builtOnly);
		const candidates = await plugin.collection.tradeCandidates(decks);
		if (!wanted()) return;
		bodyEl.empty();
		const unsure = decks.filter((d) => d.contents.errors.length || d.contents.incomplete);
		if (unsure.length) this.renderUnsure(unsure);
		if (this.builtOnly && !decks.length) hint(bodyEl, "No deck is marked as built, so no cards are kept for decks.");
		this.renderSummary(candidates);
		// Above the table, to stay in reach when the list is long.
		this.renderInsert(candidates, unsure.length > 0);
		this.renderTable(candidates);
	}

	/** Say which decks have cards that aren't known, and so not kept. */
	private renderUnsure(decks: LoadedDeck[]): void {
		const box = this.bodyEl.createDiv({ cls: "pokemon-price-warning" });
		box.createDiv({ text: "Some cards of these decks are unknown. Copies they need may be listed as spare." });
		const list = box.createEl("ul");
		for (const { name, contents } of decks) {
			const problems = errorMessages(contents.errors, "kept");
			if (!problems.length) problems.push("Japanese versions could not be loaded.");
			list.createEl("li", { text: `${name}: ${problems.join(" ")}` });
		}
		if (decks.some((d) => d.contents.incomplete)) {
			const button = box.createEl("button", { text: "Retry" });
			button.onclick = async () => {
				button.disabled = true;
				await this.drawing.redraw();
				(this.bodyEl.querySelector<HTMLElement>(".pokemon-price-warning button") ?? this.decksEl)?.focus();
			};
		}
	}

	private renderSummary(candidates: TradeCandidate[]): void {
		const { collection, price } = this.plugin;
		const surplus = candidates.reduce((s, c) => s + c.surplus, 0);
		// Only same-currency values are added up.
		const value = candidates.filter((c) => collection.inActiveCurrency(c)).reduce((s, c) => s + c.value, 0);
		const forDecks = candidates.reduce((s, c) => s + c.owned - 1 - c.surplus, 0);
		this.bodyEl.createDiv({
			cls: "pokemon-set-summary",
			text: surplus
				? `${copies(surplus, "spare ")} worth ${formatMoney(value, price.currency)}`
				: "No spare copies. Your decks need all of them.",
		});
		const kept = forDecks ? ` Besides one of each, ${copies(forDecks)} ${forDecks === 1 ? "is" : "are"} kept for decks.` : "";
		hint(this.bodyEl, `${cards(candidates.length)} owned more than once.${kept}`);
		if (candidates.some((c) => c.mayFill.length)) {
			hint(this.bodyEl, "Compare the text of the cards marked “To check” before you trade them.");
		}
	}

	private renderTable(candidates: TradeCandidate[]): void {
		const table = this.bodyEl.createEl("table", { cls: "pokemon-set-missing pokemon-trade-table" });
		const hr = table.createEl("thead").createEl("tr");
		for (const h of ["", "Card", "Owned", "Spare", "Unit", "Spare value"]) hr.createEl("th", { text: h });
		const tbody = table.createEl("tbody");
		for (const c of candidates) {
			const tr = tbody.createEl("tr");
			const td = tr.createEl("td", { cls: "pokemon-set-thumb" });
			const src = this.plugin.api.imageUrl(c.image, "low");
			if (src) td.createEl("img", { attr: { src, alt: "", width: "32", loading: "lazy" } });
			const name = tr.createEl("td");
			name.createDiv({ text: c.entry.name });
			const note = (text: string): HTMLElement => name.createDiv({ cls: "pokemon-collection-result-meta", text });
			note([c.entry.setName, c.entry.number, langLabel(c.entry.language, ""), c.entry.variant].filter(Boolean).join(" · "));
			if (c.entry.location) note(`Location: ${c.entry.location}`);
			const kept = c.owned - c.surplus;
			if (c.keptFor.length === 1) note(`Keep ${kept} for ${c.keptFor[0].deck}`);
			// Decks that aren't built share copies, so what they need can add up to more.
			else if (c.keptFor.length) note(`Keep ${kept}: ${c.keptFor.map((d) => `${d.deck} needs ${d.quantity}`).join(", ")}`);
			if (c.mayFill.length) {
				note(`To check: ${c.mayFill.join(", ")} may need it`).addClass("pokemon-deck-check");
			}
			tr.createEl("td", { text: String(c.owned) });
			tr.createEl("td", { text: String(c.surplus) });
			tr.createEl("td", { cls: "pokemon-set-price", text: c.unitPrice ? formatMoney(c.unitPrice, c.currency) : "—" });
			tr.createEl("td", { cls: "pokemon-set-price", text: c.value ? formatMoney(c.value, c.currency) : "—" });
		}
	}

	private renderInsert(candidates: TradeCandidate[], unsure: boolean): void {
		const { collection } = this.plugin;
		// Even with nothing spare, a trade note can still list cards that decks need.
		const hasTradeNote = collection.getCandidateFiles().some((f) => collection.listTypeOf(f) === "trade");
		const anySpare = candidates.some((c) => c.surplus);
		if (!hasTradeNote && !anySpare) return;
		const takesOff = hasTradeNote && candidates.some((c) => !c.surplus);
		new Setting(this.bodyEl)
			.setDesc(
				"Sets the quantity in the trade note to the spare copies." +
					(takesOff ? " Cards without a spare copy are taken off the note." : "")
			)
			.addButton((b) => {
				b.setButtonText(`${anySpare ? "Add to" : "Update"} trade note${unsure ? " anyway" : ""}…`).onClick(() => {
					this.close();
					this.onInsert(candidates);
				});
				if (!unsure) b.setCta();
			});
	}

	onClose(): void {
		this.drawing.unload();
		this.contentEl.empty();
	}
}
