import type PokemonCollectionPlugin from "../main";
import { Drawing } from "./Drawing";

/** Draws decks, again whenever decks or your cards change. */
export class DeckDrawing extends Drawing {
	private plugin: PokemonCollectionPlugin;

	constructor(
		plugin: PokemonCollectionPlugin,
		messageEl: HTMLElement,
		draw: (wanted: () => boolean) => Promise<void>
	) {
		super(messageEl, draw);
		this.plugin = plugin;
	}

	onload(): void {
		this.register(this.plugin.deckLibrary.onChange(() => void this.redraw()));
	}
}
