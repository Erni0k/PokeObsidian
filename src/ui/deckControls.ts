/** Controls shared by the Decks view and the `pokemon-deck` block. */
import { App, Notice, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { Deck, errorMessages } from "../deck";
import { errorText } from "../errors";
import type { WishlistResult } from "../services/DeckEditor";
import { DeckExport, exportDeck } from "../services/deckExport";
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

/** Unlike `disabled`, this leaves the focus on the button. */
export function setInactive(button: HTMLButtonElement, inactive: boolean): void {
	button.setAttribute("aria-disabled", String(inactive));
}

/** Run `action` on a click. Clicks while it runs do nothing. */
export function onClickOnce(button: HTMLButtonElement, action: () => Promise<unknown>): void {
	let running = false;
	button.onclick = async () => {
		if (running) return;
		running = true;
		setInactive(button, true);
		try {
			await action();
		} finally {
			running = false;
			setInactive(button, false);
		}
	};
}

/** A button that copies a deck in the format of TCG Live. */
export function copyButton(parent: HTMLElement, plugin: PokemonCollectionPlugin, deck: Deck): void {
	onClickOnce(parent.createEl("button", { text: "Copy for TCG Live" }), async () => {
		try {
			const result = await exportDeck(plugin, deck);
			if (result.text) await navigator.clipboard.writeText(result.text);
			// What is missing from the copy should not go unnoticed.
			new Notice(createFragment((f) => copiedMessages(result).forEach((text) => f.createDiv({ text }))), result.leftOut.length ? 0 : result.notes.length ? 10000 : undefined);
		} catch (err) {
			console.error("[pokemon-collection] failed to copy a deck", err);
			new Notice(`Could not copy the deck: ${errorText(err)}.`, 10000);
		}
	});
}

export function copiedMessages({ copies, leftOut, notes }: DeckExport): string[] {
	const copied = copies ? `Copied ${cards(copies)} for TCG Live.` : "Nothing copied.";
	return [copied, ...errorMessages(leftOut, "copied"), ...notes];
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

export const cards = (n: number): string => `${n} card${n === 1 ? "" : "s"}`;

export function wishlistMessage({ added, failed, unsure }: WishlistResult, wishlist: string): string {
	if (!added && !failed) return `${wishlist} already has the missing cards.`;
	return [
		added ? `Added ${cards(added)} to ${wishlist}.` : "",
		unsure ? `Some prices could not be loaded, so ${cards(unsure)} may not be the cheapest version.` : "",
		failed ? `${cards(failed)} could not be loaded. Check your connection.` : "",
	]
		.filter(Boolean)
		.join(" ");
}
