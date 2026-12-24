import type { CardAdd } from "../types";

/** Notes named in the message before the rest is only counted. */
const MAX_NAMED = 3;

/** "Added 2× Pikachu (reverse, LP) to Pokemon/Common." for the cards added and the notes they went to. */
export function addedMessage(cards: CardAdd[], paths: string[]): string {
	const notes = paths.map((path) => path.replace(/\.md$/, ""));
	if (cards.length === 1) {
		const { entry, qty } = cards[0];
		const details = [entry.variant];
		if (entry.grade) details.push(entry.grade);
		else if (entry.condition !== "NM") details.push(entry.condition);
		return `Added ${qty}× ${entry.name} (${details.join(", ")}) to ${notes[0]}.`;
	}
	const copies = cards.reduce((n, card) => n + card.qty, 0);
	if (notes.length === 1) return `Added ${copies} cards to ${notes[0]}.`;
	const more = notes.length > MAX_NAMED ? ` and ${notes.length - MAX_NAMED} more` : "";
	return `Added ${copies} cards to ${notes.length} notes: ${notes.slice(0, MAX_NAMED).join(", ")}${more}.`;
}
