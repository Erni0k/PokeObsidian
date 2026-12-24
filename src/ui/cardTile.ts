/** Parts of a card tile, for the gallery, the dashboard and the `pokemon-collect` block. */
import type PokemonCollectionPlugin from "../main";
import { CardHistoryModal } from "./CardHistory";

/** Fill `parent` with the lazy thumbnail of a card, or with its name when there is no image. */
export function cardImage(plugin: PokemonCollectionPlugin, parent: HTMLElement, image: string | undefined, name: string): void {
	const src = plugin.api.imageUrl(image, "low");
	const placeholder = (): void => {
		parent.querySelector("img")?.remove();
		parent.createDiv({ cls: "pokemon-gallery-placeholder", text: name });
	};
	if (!src) {
		placeholder();
		return;
	}
	const img = parent.createEl("img", { attr: { src, alt: name, loading: "lazy", decoding: "async" } });
	img.onerror = placeholder;
}

/** Open the price history of a card with a click on its image. */
export function historyOnClick(plugin: PokemonCollectionPlugin, el: HTMLElement, printingKey: string): void {
	el.onclick = (ev) => {
		// Obsidian would also open its own viewer for the image, behind the window.
		ev.stopPropagation();
		new CardHistoryModal(plugin, printingKey).open();
	};
}

/** The name of a card and a line of details under its image. Returns the caption. */
export function cardCaption(tile: HTMLElement, name: string, meta: string, metaTitle = ""): HTMLElement {
	const caption = tile.createDiv({ cls: "pokemon-gallery-caption" });
	caption.createDiv({ cls: "pokemon-gallery-name", text: name, attr: { title: name } });
	const metaEl = caption.createDiv({ cls: "pokemon-gallery-meta", text: meta });
	if (metaTitle) metaEl.title = metaTitle;
	return caption;
}

/** "×3" in the corner of a card's image, when there are several copies. */
export function copiesBadge(imageEl: HTMLElement, copies: number): void {
	if (copies > 1) imageEl.createSpan({ cls: "pokemon-gallery-qty", text: `×${copies}` });
}
