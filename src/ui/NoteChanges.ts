import { Component, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";

/** Wait for this long after a change, since one action can write several notes. */
const DELAY_MS = 800;

/** Calls `onChange` shortly after a note changed that can hold your cards. */
export class NoteChanges extends Component {
	private plugin: PokemonCollectionPlugin;
	private onChange: () => void;
	private inScope: (file: TFile) => boolean;
	private timer: number | null = null;

	/** `inScope` narrows down the notes, by default to those in the collection folder. */
	constructor(plugin: PokemonCollectionPlugin, onChange: () => void, inScope?: (file: TFile) => boolean) {
		super();
		this.plugin = plugin;
		this.onChange = onChange;
		this.inScope = inScope ?? ((file) => plugin.collection.getCandidateFiles().some((f) => f.path === file.path));
	}

	onload(): void {
		this.registerEvent(
			this.plugin.app.metadataCache.on("changed", (file) => {
				if (!this.inScope(file)) return;
				this.cancel();
				this.timer = window.setTimeout(this.onChange, DELAY_MS);
			})
		);
	}

	onunload(): void {
		this.cancel();
	}

	private cancel(): void {
		if (this.timer !== null) window.clearTimeout(this.timer);
	}
}
