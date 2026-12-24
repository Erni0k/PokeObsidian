import { MarkdownPostProcessorContext, MarkdownRenderChild } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { deckIndexAt } from "../deckNote";
import { DeckDrawing } from "./DeckDrawing";
import { hint, renderDeck } from "./deckRenderer";

/**
 * ```pokemon-deck: a deck list with the copies you own of each card, counting
 * every version that works the same. Redrawn when your cards or decks change.
 */
export class DeckBlock extends MarkdownRenderChild {
	private plugin: PokemonCollectionPlugin;
	private source: string;
	private ctx: MarkdownPostProcessorContext;
	private drawing: DeckDrawing;

	constructor(
		plugin: PokemonCollectionPlugin,
		containerEl: HTMLElement,
		source: string,
		ctx: MarkdownPostProcessorContext
	) {
		super(containerEl);
		this.plugin = plugin;
		this.source = source;
		this.ctx = ctx;
		this.drawing = this.addChild(new DeckDrawing(plugin, containerEl, (wanted) => this.draw(wanted)));
	}

	render(): Promise<void> {
		return this.drawing.redraw();
	}

	private async draw(wanted: () => boolean): Promise<void> {
		const root = this.containerEl;
		root.addClass("pokemon-deck");
		if (!this.source.trim()) {
			root.empty();
			hint(root, "Paste a deck list exported from TCG Live or PokemonCard.io into this block.");
			return;
		}
		if (!root.hasChildNodes()) hint(root, "Loading deck…");
		const section = this.ctx.getSectionInfo(root);
		const index = section ? deckIndexAt(section.text, section.lineStart, section.lineEnd, this.source) : -1;
		const deck = await this.plugin.deckLibrary.countBlock(this.source, this.ctx.sourcePath, index);
		if (!wanted()) return;
		await renderDeck(this.plugin, root, deck, { wanted, retry: () => void this.render() });
	}
}
