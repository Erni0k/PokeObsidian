/** Draws a deck compared with your collection, for the pokemon-deck block and the Decks view. */
import type PokemonCollectionPlugin from "../main";
import { formatMoney } from "../currency";
import { otherLanguage } from "../language";
import {
	copiesText,
	countCopies,
	Deck,
	DECK_SECTIONS,
	DeckCard,
	deckWarnings,
	errorMessages,
	missingCost,
	DeckEntry,
	MissingCard,
	MissingPrices,
	OwnedVersion,
	reservedNote,
	standardNote,
} from "../deck";
import { copyButton } from "./deckControls";

interface RenderOptions {
	/** Whether the result is still needed; prices stop loading when it isn't. */
	wanted: () => boolean;
	/** Draw again, looking up what could not be loaded. */
	retry: () => void;
	/** Adds controls to the row of a card. */
	addControls?: (row: HTMLElement, card: DeckCard) => void;
}

/** "12 missing: €3.40 for the cheapest versions · 1 not found". Without `prices`, says that they are loading. */
export function deckStatus(deck: Deck, prices?: MissingPrices): string {
	const parts: string[] = [];
	if (deck.missing) parts.push(`${deck.missing} missing: ${prices ? missingCost(prices) : "looking up prices…"}`);
	else if (deck.total && !deck.errors.length) parts.push("No cards missing");
	if (deck.unknown) parts.push(`${deck.unknown} not found`);
	return parts.join(" · ");
}

/** "45/60 owned" with a bar. */
export function renderOwned(parent: HTMLElement, deck: Deck): void {
	parent.createDiv({ cls: "pokemon-deck-owned", text: `${deck.have}/${deck.total} owned` });
	const bar = parent.createEl("progress", { attr: { "aria-hidden": "true" } });
	bar.max = deck.total || 1;
	bar.value = deck.have;
}

export function hint(root: HTMLElement, text: string): void {
	root.createEl("p", { cls: "pokemon-collection-hint", text });
}

/** Replace the content of `root` with the deck, then add the prices of the missing cards. */
export async function renderDeck(
	plugin: PokemonCollectionPlugin,
	root: HTMLElement,
	deck: Deck,
	{ wanted, retry, addControls }: RenderOptions
): Promise<void> {
	root.empty();
	const status = renderSummary(root, deck);
	renderProblems(root, deck);
	renderActions(plugin, root, deck, retry);
	const priceEls = renderCards(plugin, root, deck.cards, addControls);
	renderNotes(root, deck.cards);
	if (!deck.missing) return;

	const prices = await plugin.decks.priceMissing(deck.cards, wanted);
	if (!wanted()) return;
	status.setText(deckStatus(deck, prices));
	for (const missing of prices.cards) priceEls.get(missing.card)?.setText(cheapestText(missing, prices.currency));
	hint(root, `${prices.sourceLabel} prices. Japanese versions and versions to check are left out.`);
	if (prices.cards.some((m) => m.incomplete)) {
		hint(root, "Some prices could not be loaded, so there may be cheaper versions.");
	}
}

/** Returns the element for {@link deckStatus}. */
function renderSummary(root: HTMLElement, deck: Deck): HTMLElement {
	const summary = root.createDiv({ cls: "pokemon-deck-summary" });
	renderOwned(summary, deck);
	const status = summary.createDiv({ text: deckStatus(deck) });
	const reserved = reservedNote(deck);
	if (reserved) summary.createDiv({ text: reserved });
	const toCheck = deck.cards.reduce((sum, c) => sum + countCopies(c.toCheck), 0);
	if (toCheck) {
		summary.createDiv({
			cls: "pokemon-deck-check",
			text: `You may own ${toCheck} of the missing cards. Compare the text of the versions marked “To check”.`,
		});
	}
	return status;
}

function renderProblems(root: HTMLElement, deck: Deck): void {
	const problems = [...errorMessages(deck.errors), ...deckWarnings(deck), ...deck.notes];
	if (deck.uncertain.length) {
		problems.push(`Some cards of ${deck.uncertain.join(", ")} could not be loaded, so copies used there may be counted here.`);
	}
	if (problems.length) {
		const list = root.createEl("ul", { cls: "pokemon-price-warning" });
		for (const text of problems) list.createEl("li", { text });
	}
}

function renderActions(plugin: PokemonCollectionPlugin, root: HTMLElement, deck: Deck, retry: () => void): void {
	const canRetry = deck.incomplete || deck.uncertain.length > 0;
	if (!canRetry && !deck.total) return;
	const actions = root.createDiv({ cls: "pokemon-collection-actions pokemon-deck-actions" });
	if (canRetry) {
		const button = actions.createEl("button", { text: "Retry" });
		button.title = "Look up the cards that could not be loaded";
		button.onclick = () => {
			button.disabled = true;
			retry();
		};
	}
	if (deck.total) copyButton(actions, plugin, deck);
}

/** Returns the element for the cheapest version of each card. */
function renderCards(
	plugin: PokemonCollectionPlugin,
	root: HTMLElement,
	cards: DeckCard[],
	addControls: RenderOptions["addControls"]
): Map<DeckEntry, HTMLElement> {
	const priceEls = new Map<DeckEntry, HTMLElement>();
	for (const { category, title } of DECK_SECTIONS) {
		const section = cards.filter((c) => c.category === category);
		if (!section.length) continue;
		const copies = section.reduce((sum, c) => sum + c.need, 0);
		root.createEl("h4", { cls: "pokemon-deck-section", text: `${title}: ${copies}` });
		const list = root.createDiv({ cls: "pokemon-deck-cards", attr: { role: "list" } });
		for (const card of section) {
			const { row, price } = renderCard(plugin, list, card);
			priceEls.set(card, price);
			addControls?.(row, card);
		}
	}
	return priceEls;
}

function renderCard(
	plugin: PokemonCollectionPlugin,
	list: HTMLElement,
	card: DeckCard
): { row: HTMLElement; price: HTMLElement } {
	const row = list.createDiv({ cls: "pokemon-deck-card", attr: { role: "listitem" } });
	row.toggleClass("is-missing", !card.have);
	const thumb = row.createDiv({ cls: "pokemon-deck-thumb" });
	// TCGdex has no image of some prints, mostly basic energy.
	const src = plugin.api.imageUrl(card.versions.find((v) => v.image)?.image, "low");
	if (src) thumb.createEl("img", { attr: { src, alt: "", loading: "lazy", decoding: "async" } });

	const versionList = (versions: OwnedVersion[]): string =>
		versions
			.map((v) => {
				// Kept on one line, apart from the set name.
				const version = [v.setName, v.number, otherLanguage(v.language, plugin.settings.preferredLanguage), `×${v.quantity}`]
					.filter(Boolean)
					.join("\u00a0");
				return v.location ? `${version} (${v.location})` : version;
			})
			.join(", ");
	const info = row.createDiv({ cls: "pokemon-deck-info" });
	info.createDiv({ cls: "pokemon-deck-name", text: card.name });
	if (card.owned.length) info.createDiv({ text: `Owned: ${versionList(card.owned)}` });
	if (card.have < card.need && card.elsewhere.length) {
		info.createDiv({ cls: "pokemon-deck-check", text: `Used in: ${copiesText(card.elsewhere)}` });
	}
	if (card.toCheck.length) {
		info.createDiv({ cls: "pokemon-deck-check", text: `To check: ${versionList(card.toCheck)}` });
	}
	const price = info.createDiv();
	const count = row.createDiv({ cls: "pokemon-deck-count", text: `${card.have}/${card.need}` });
	count.toggleClass("is-short", card.have < card.need);
	return { row, price };
}

function cheapestText({ copies, cheapest }: MissingCard, currency: string): string {
	if (!cheapest) return "No price found";
	const { price, print } = cheapest;
	const each = copies > 1 ? " each" : "";
	return `Cheapest: ${formatMoney(price, currency)}${each}, ${print.set?.name ?? ""}\u00a0${print.localId ?? ""}`;
}

function renderNotes(root: HTMLElement, cards: DeckCard[]): void {
	if (!cards.length) return;
	hint(root, standardNote(cards));
	if (cards.some((c) => !c.complete)) {
		hint(root, "Japanese versions could not be loaded, so Japanese copies may be missing from the count.");
	}
}
