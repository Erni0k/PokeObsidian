import { Editor, MarkdownView, Notice, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CardAdd, CollectionEntry } from "../types";
import { errorText } from "../errors";
import { createNote, findNote } from "../notes";

/** Replace the whole document while keeping the cursor position stable. */
export function setEditorValue(editor: Editor, value: string): void {
	const cursor = editor.getCursor();
	editor.setValue(value);
	editor.setCursor(Math.min(cursor.line, editor.lineCount() - 1), cursor.ch);
}

export interface InsertOptions {
	/** Refuse to write to a wishlist or trade list. */
	ownedOnly?: boolean;
}

/** Reads and writes notes. Call the modify methods inside {@link enqueue}, so writes never interleave. */
export class NoteWriter {
	private plugin: PokemonCollectionPlugin;
	/** Serializes note writes so rapid adds (continuous / bulk) never interleave. */
	private queue: Promise<unknown> = Promise.resolve();

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** Run a note write after any write already in progress. */
	enqueue<T>(task: () => Promise<T>): Promise<T> {
		const next = this.queue.then(task, task);
		this.queue = next.catch(() => undefined);
		return next;
	}

	/** The active view, if `file` is being edited in it. */
	private editingView(file: TFile): MarkdownView | null {
		const view = this.plugin.app.workspace.getActiveViewOfType(MarkdownView);
		return view && view.file === file && view.getMode() === "source" ? view : null;
	}

	/** A note's current content, including edits that aren't saved yet. */
	async read(file: TFile): Promise<string> {
		return this.editingView(file)?.editor.getValue() ?? this.plugin.app.vault.read(file);
	}

	/**
	 * Rewrite a note's content: through the live editor when the note is open
	 * in an editing mode (keeps the cursor and unsaved buffer), else on disk.
	 * Resolves once the new content is saved.
	 */
	async modify(file: TFile, fn: (content: string) => string): Promise<void> {
		const view = this.editingView(file);
		if (!view) {
			await this.plugin.app.vault.process(file, fn);
			return;
		}
		const before = view.editor.getValue();
		const after = fn(before);
		if (after === before) return;
		setEditorValue(view.editor, after);
		try {
			await view.save();
		} catch (err) {
			// A failed write must leave the note as it was, not with a change that is saved later.
			if (view.file === file && view.editor.getValue() === after) setEditorValue(view.editor, before);
			throw err;
		}
	}

	/** Like {@link modify}, for the note at `path`; created if missing. Returns the note's path as it is in the vault. */
	async modifyOrCreate(path: string, fn: (content: string) => string): Promise<string> {
		const { vault } = this.plugin.app;
		const note = findNote(vault, path);
		if (!note) return (await createNote(vault, path, fn(""))).path;
		await this.modify(note, fn);
		return note.path;
	}

	/** Insert cards into their notes. Returns the cards and notes that were written. */
	async insertByNote(
		byNote: Map<string, CardAdd[]>,
		options: InsertOptions = {}
	): Promise<{ cards: CardAdd[]; paths: string[] }> {
		const written: { cards: CardAdd[]; paths: string[] } = { cards: [], paths: [] };
		for (const [path, cards] of byNote) {
			const note = await this.insertCards(path, cards, options);
			if (note === null) continue;
			written.cards.push(...cards);
			if (!written.paths.includes(note)) written.paths.push(note);
		}
		return written;
	}

	/**
	 * Insert cards into the note at `path` (created if missing) in a single
	 * write. Returns the note's path, or null after a notice if it failed.
	 */
	insertCards(
		path: string,
		cards: CardAdd[],
		{ ownedOnly = false }: InsertOptions = {}
	): Promise<string | null> {
		return this.enqueue(async () => {
			try {
				return await this.modifyOrCreate(path, (content) => {
					if (ownedOnly) this.plugin.collection.requireList(content, "collection");
					return cards.reduce((c, card) => this.withEntry(c, card.entry, card.qty), content);
				});
			} catch (err) {
				console.error("[pokemon-collection] failed to insert cards", err);
				const what = cards.length === 1 ? cards[0].entry.name : "cards";
				new Notice(
					`Could not add ${what} to ${path.replace(/\.md$/, "")}: ${errorText(err)}`,
					10000
				);
				return null;
			}
		});
	}

	/** Return `content` with the card upserted into its collection section. */
	withEntry(content: string, entry: CollectionEntry, addQty: number): string {
		const md = this.plugin.markdown;
		return md.putEntries(
			content,
			md.autoSort(md.upsert(md.parseEntries(content), entry, addQty))
		);
	}
}
