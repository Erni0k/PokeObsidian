import { Component } from "obsidian";
import { errorText } from "../errors";

/** Draws something that loads, and offers to try again when that fails. */
export class Drawing extends Component {
	/** Emptied to show an error. */
	private messageEl: HTMLElement;
	private draw: (wanted: () => boolean) => Promise<void>;
	/** Number of the latest drawing. An older one stops when this has moved on, as it also does on unload. */
	private drawings = 0;

	/** `draw` has to stop when `wanted` says no. */
	constructor(messageEl: HTMLElement, draw: (wanted: () => boolean) => Promise<void>) {
		super();
		this.messageEl = messageEl;
		this.draw = draw;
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
			console.error("[pokemon-collection] failed to draw", err);
			if (!wanted()) return;
			this.messageEl.empty();
			this.messageEl.createEl("p", { cls: "pokemon-collection-error", text: `Could not load: ${errorText(err)}.` });
			this.messageEl.createEl("button", { text: "Retry" }).onclick = () => void this.redraw();
		}
	}
}
