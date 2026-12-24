/** Controls shared by the deck list and the deck editor. */
import { App, Notice, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { Deck } from "../deck";
import { errorText } from "../errors";
import type { WishlistResult } from "../services/DeckEditor";
import type { ListedDeck } from "../services/DeckLibrary";
import { withListNote } from "./listNotes";

export function openNote(app: App, file: TFile): void {
	void app.workspace.getLeaf("tab").openFile(file);
}

/** Run a change of a deck. If it fails, say so with `failure` and the reason. Resolves to whether it worked. */
export async function tryChange(failure: string, change: () => Promise<void>): Promise<boolean> {
	try {
		await change();
		return true;
	} catch (err) {
		console.error("[pokemon-collection] failed to change a deck", err);
		new Notice(`${failure}: ${errorText(err)}.`, 10000);
		return false;
	}
}

/** A checkbox that marks a deck as built. */
export function builtCheckbox(parent: HTMLElement, plugin: PokemonCollectionPlugin, deck: ListedDeck): HTMLInputElement {
	const title = `While ${deck.name} is built, other decks can't use its cards`;
	const label = parent.createEl("label", { cls: "pokemon-decks-built", title });
	const box = label.createEl("input", { type: "checkbox", title });
	label.appendText("Built");
	box.checked = deck.built;
	box.onchange = async () => {
		const built = box.checked;
		const done = await tryChange(`Could not change ${deck.name}`, () => plugin.deckEditor.setBuilt(deck.file, built));
		if (!done) box.checked = !built;
	};
	return box;
}

/** Add the cards `deck` is missing to a wishlist, and say how it went. */
export function addMissingToWishlist(plugin: PokemonCollectionPlugin, deck: Deck): Promise<void> {
	return withListNote(plugin, "wishlist", "Add missing cards to which wishlist?", async (wishlist) => {
		try {
			const result = await plugin.deckEditor.addMissing(deck, wishlist);
			new Notice(wishlistMessage(result, wishlist.basename), result.failed || result.unsure ? 10000 : undefined);
		} catch (err) {
			console.error("[pokemon-collection] failed to write the wishlist", err);
			new Notice(`Could not write to ${wishlist.basename}: ${errorText(err)}.`, 10000);
		}
	});
}

export function wishlistMessage({ added, failed, unsure }: WishlistResult, wishlist: string): string {
	const cards = (n: number): string => `${n} card${n === 1 ? "" : "s"}`;
	if (!added && !failed) return `${wishlist} already has the missing cards.`;
	return [
		added ? `Added ${cards(added)} to ${wishlist}.` : "",
		unsure ? `Some prices could not be loaded, so ${cards(unsure)} may not be the cheapest version.` : "",
		failed ? `${cards(failed)} could not be loaded. Check your connection.` : "",
	]
		.filter(Boolean)
		.join(" ");
}
