import { debounce, MarkdownRenderChild } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { formatMoney } from "../currency";
import { otherLanguage } from "../language";
import {
	CardPool,
	countCopies,
	countDeck,
	Deck,
	DeckCard,
	DeckContents,
	DeckEntry,
	deckWarnings,
	errorMessages,
	missingCost,
	MissingCard,
	OwnedVersion,
	standardNote,
} from "../deck";

const SECTIONS = [
	{ category: "Pokemon", title: "Pokémon" },
	{ category: "Trainer", title: "Trainer" },
	{ category: "Energy", title: "Energy" },
];

function cheapestText({ copies, cheapest }: MissingCard, currency: string): string {
	if (!cheapest) return "No price found";
	const price = `${formatMoney(cheapest.price, currency)}${copies > 1 ? " each" : ""}`;
	return `Cheapest: ${price}, ${cheapest.setName}\u00a0${cheapest.number}`;
}

/**
 * ```pokemon-deck: a deck list with the copies you own of each card, counting
 * every version that works the same. Redrawn when a collection note changes.
 */
export class DeckBlock extends MarkdownRenderChild {
	private plugin: PokemonCollectionPlugin;
	private source: string;
	/** The list's cards, kept so that a change in the collection only counts them again. */
	private contents: DeckContents | null = null;
	/** Number of the latest render. An older one stops when this has moved on, as it also does on unload. */
	private renders = 0;

	constructor(plugin: PokemonCollectionPlugin, containerEl: HTMLElement, source: string) {
		super(containerEl);
		this.plugin = plugin;
		this.source = source;
	}

	onload(): void {
		const rerender = debounce(() => void this.render(), 800, true);
		this.register(() => rerender.cancel());
		this.registerEvent(
			this.plugin.app.metadataCache.on("changed", (file) => {
				if (this.plugin.collection.getCandidateFiles().includes(file)) rerender();
			})
		);
	}

	onunload(): void {
		this.renders++;
	}

	async render(): Promise<void> {
		const render = ++this.renders;
		const root = this.containerEl;
		root.addClass("pokemon-deck");
		if (!this.source.trim()) {
			root.empty();
			this.hint(root, "Paste a deck list exported from TCG Live or PokemonCard.io into this block.");
			return;
		}
		if (!root.hasChildNodes()) this.hint(root, "Loading deck…");

		const wanted = (): boolean => render === this.renders;
		const { collection, decks } = this.plugin;
		if (!this.contents || this.contents.incomplete) this.contents = await decks.lookUp(this.source);
		const owned = await collection.scan(["collection"]);
		if (!wanted()) return;
		const deck = countDeck(this.contents, new CardPool(owned));
		root.empty();
		const cost = this.renderSummary(root, deck);
		this.renderProblems(root, deck);
		const prices = this.renderCards(root, deck.cards);
		this.renderNotes(root, deck.cards);
		if (!deck.missing) return;

		const missing = await decks.priceMissing(deck.cards, wanted);
		if (!wanted()) return;
		cost.setText(`: ${missingCost(missing)}`);
		for (const m of missing.cards) prices.get(m.card)?.setText(cheapestText(m, missing.currency));
		this.hint(root, `${missing.sourceLabel} prices. Japanese versions and versions to check are left out.`);
	}

	/** Returns the element for the cost of the missing cards. */
	private renderSummary(root: HTMLElement, deck: Deck): HTMLElement {
		const summary = root.createDiv({ cls: "pokemon-deck-summary" });
		summary.createDiv({ cls: "pokemon-deck-owned", text: `${deck.have}/${deck.total} owned` });
		const bar = summary.createEl("progress", { attr: { "aria-hidden": "true" } });
		bar.max = deck.total;
		bar.value = deck.have;
		const line = summary.createDiv();
		if (deck.missing) line.createSpan({ text: `${deck.missing} missing` });
		else if (!deck.errors.length) line.createSpan({ text: "No cards missing" });
		const cost = line.createSpan({ text: deck.missing ? ": looking up prices…" : "" });
		if (deck.unknown) line.createSpan({ text: `${deck.missing ? " · " : ""}${deck.unknown} not found` });
		const toCheck = deck.cards.reduce((sum, c) => sum + countCopies(c.toCheck), 0);
		if (toCheck) {
			summary.createDiv({
				cls: "pokemon-deck-check",
				text: `You may own ${toCheck} of the missing cards. Compare the text of the versions marked “To check”.`,
			});
		}
		return cost;
	}

	private renderProblems(root: HTMLElement, deck: Deck): void {
		const problems = [...errorMessages(deck.errors), ...deckWarnings(deck), ...deck.notes];
		if (problems.length) {
			const list = root.createEl("ul", { cls: "pokemon-price-warning" });
			for (const text of problems) list.createEl("li", { text });
		}
		if (deck.incomplete) {
			const retry = root.createEl("button", { text: "Retry" });
			retry.title = "Look up the cards that could not be loaded";
			retry.onclick = () => {
				retry.disabled = true;
				void this.render();
			};
		}
	}

	/** Returns the element for the cheapest version of each card. */
	private renderCards(root: HTMLElement, cards: DeckCard[]): Map<DeckEntry, HTMLElement> {
		const prices = new Map<DeckEntry, HTMLElement>();
		for (const { category, title } of SECTIONS) {
			const section = cards.filter((c) => c.category === category);
			if (!section.length) continue;
			const copies = section.reduce((sum, c) => sum + c.need, 0);
			root.createEl("h4", { cls: "pokemon-deck-section", text: `${title}: ${copies}` });
			const list = root.createDiv({ cls: "pokemon-deck-cards", attr: { role: "list" } });
			for (const card of section) prices.set(card, this.renderCard(list, card));
		}
		return prices;
	}

	private renderCard(list: HTMLElement, card: DeckCard): HTMLElement {
		const row = list.createDiv({ cls: "pokemon-deck-card", attr: { role: "listitem" } });
		row.toggleClass("is-missing", !card.have);
		const thumb = row.createDiv({ cls: "pokemon-deck-thumb" });
		// TCGdex has no image of some prints, mostly basic energy.
		const src = this.plugin.api.imageUrl(card.versions.find((v) => v.image)?.image, "low");
		if (src) thumb.createEl("img", { attr: { src, alt: "", loading: "lazy", decoding: "async" } });

		const info = row.createDiv({ cls: "pokemon-deck-info" });
		info.createDiv({ cls: "pokemon-deck-name", text: card.name });
		if (card.owned.length) info.createDiv({ text: `Owned: ${this.versionList(card.owned)}` });
		if (card.toCheck.length) {
			info.createDiv({ cls: "pokemon-deck-check", text: `To check: ${this.versionList(card.toCheck)}` });
		}
		const price = info.createDiv();
		const count = row.createDiv({ cls: "pokemon-deck-count", text: `${card.have}/${card.need}` });
		count.toggleClass("is-short", card.have < card.need);
		return price;
	}

	private versionList(versions: OwnedVersion[]): string {
		const usual = this.plugin.settings.preferredLanguage;
		return versions
			.map((v) =>
				// Kept on one line, apart from the set name.
				[v.setName, v.number, otherLanguage(v.language, usual), `×${v.quantity}`].filter(Boolean).join("\u00a0")
			)
			.join(", ");
	}

	private renderNotes(root: HTMLElement, cards: DeckCard[]): void {
		if (!cards.length) return;
		this.hint(root, standardNote(cards));
		if (cards.some((c) => !c.complete)) {
			this.hint(root, "Japanese versions could not be loaded, so Japanese copies may be missing from the count.");
		}
	}

	private hint(root: HTMLElement, text: string): void {
		root.createEl("p", { cls: "pokemon-collection-hint", text });
	}
}
