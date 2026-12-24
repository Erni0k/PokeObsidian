import { Component } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { errorText } from "../errors";

/** Draws decks, again whenever decks or your cards change. */
export class DeckDrawing extends Component {
	private plugin: PokemonCollectionPlugin;
	/** Emptied to show an error. */
	private messageEl: HTMLElement;
	private draw: (wanted: () => boolean) => Promise<void>;
	/** Number of the latest drawing. An older one stops when this has moved on, as it also does on unload. */
	private drawings = 0;

	/** `draw` has to stop when `wanted` says no. */
	constructor(
		plugin: PokemonCollectionPlugin,
		messageEl: HTMLElement,
		draw: (wanted: () => boolean) => Promise<void>
	) {
		super();
		this.plugin = plugin;
		this.messageEl = messageEl;
		this.draw = draw;
	}

	onload(): void {
		this.register(this.plugin.deckLibrary.onChange(() => void this.redraw()));
	}

	onunload(): void {
		this.drawings++;
	}

	async redraw(): Promise<void> {
		const drawing = ++this.drawings;
		const wanted = (): boolean => drawing === this.drawings;
		try {
			await this.draw(wanted);
		} catch (err) {
			console.error("[pokemon-collection] failed to show decks", err);
			if (!wanted()) return;
			this.messageEl.empty();
			this.messageEl.createEl("p", { cls: "pokemon-collection-error", text: `Could not load: ${errorText(err)}.` });
			this.messageEl.createEl("button", { text: "Retry" }).onclick = () => void this.redraw();
		}
	}
}
