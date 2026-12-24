import { App, Component, ItemView, WorkspaceLeaf, requireApiVersion } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { DeckPlace } from "../services/DeckLibrary";
import { DeckEditorPane } from "./DeckEditorPane";
import { DeckListPane } from "./DeckListPane";

export const DECKS_VIEW = "pokemon-collection-decks";

/** Show the Decks view, in its tab if it is already open. */
export async function openDecks({ workspace }: App): Promise<void> {
	let leaf = workspace.getLeavesOfType(DECKS_VIEW)[0];
	if (!leaf) {
		leaf = workspace.getLeaf("tab");
		await leaf.setViewState({ type: DECKS_VIEW, active: true });
	}
	if (requireApiVersion("1.7.2")) {
		await workspace.revealLeaf(leaf);
		return;
	}
	const root = leaf.getRoot();
	[workspace.leftSplit, workspace.rightSplit].find((side) => side === root)?.expand();
	workspace.setActiveLeaf(leaf, { focus: true });
}

/** Every deck with the cards you own and miss, or the editor of one of them. */
export class DecksView extends ItemView {
	private plugin: PokemonCollectionPlugin;
	private pane: Component | null = null;

	constructor(leaf: WorkspaceLeaf, plugin: PokemonCollectionPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return DECKS_VIEW;
	}

	getDisplayText(): string {
		return "Decks";
	}

	getIcon(): string {
		return "layers";
	}

	async onOpen(): Promise<void> {
		// The same look as the block in a note.
		this.contentEl.addClasses(["pokemon-decks", "markdown-rendered"]);
		// A view restored at startup opens before the vault's notes are known.
		this.app.workspace.onLayoutReady(() => this.showList());
	}

	private showList(): void {
		this.show(new DeckListPane(this.plugin, this.contentEl, (deck) => this.showEditor(deck)));
	}

	private showEditor(deck: DeckPlace): void {
		this.show(new DeckEditorPane(this.plugin, this.contentEl, deck, () => this.showList()));
	}

	private show(pane: Component): void {
		const { contentEl } = this;
		const hadFocus = contentEl.contains(contentEl.doc.activeElement);
		if (this.pane) this.removeChild(this.pane);
		contentEl.empty();
		contentEl.scrollTop = 0;
		this.pane = this.addChild(pane);
		if (hadFocus) contentEl.querySelector("button")?.focus();
	}
}
