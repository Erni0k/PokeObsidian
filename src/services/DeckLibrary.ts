import { debounce, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { countDeck, Deck, DeckContents, LoadedDeck, OwnedCard } from "../deck";
import { deckListsIn, findDeck, isBuilt, sameList, SeenDeck } from "../deckNote";
import { mapParallel } from "../parallel";

/** Decks loaded at once; each makes several requests at a time itself. */
export const DECKS_AT_ONCE = 2;
/** Deck lists whose cards are kept in memory. */
const MAX_LOADED = 100;

/** What a note says about decks and the cards for them. */
interface NoteFacts {
	lists: string[];
	built: boolean;
	/** Cards you own. */
	owned: OwnedCard[];
}

const NO_FACTS: NoteFacts = { lists: [], built: false, owned: [] };

/** A deck list and whether its cards are in use, and so not free for other decks. */
interface NamedDeck {
	name: string;
	list: string;
	built: boolean;
}

/** Where a deck list is. */
export interface DeckPlace {
	file: TFile;
	/** Position among the note's decks. */
	index: number;
	/** Finds the deck again after others in the note come or go. */
	seen?: SeenDeck;
}

/** A deck in a note of the collection folder. */
export interface ListedDeck extends NamedDeck, DeckPlace {}

/**
 * The decks in the collection folder and the cards you own, to count which
 * copies are free. Reads each note once, and again only when it changes.
 */
export class DeckLibrary {
	private plugin: PokemonCollectionPlugin;
	private notes = new Map<TFile, NoteFacts>();
	/** Whether the notes were read since the start or the last reset. */
	private loaded = false;
	/** Notes to read again. */
	private changed = new Set<TFile>();
	/** Whether decks or cards in a changed note turned out different since the listeners heard of it. */
	private differs = false;
	/** The last read of notes. One waits for another, so that an older text never replaces a newer one. */
	private reading: Promise<unknown> = Promise.resolve();
	/** Cards by deck list, so that a change in the collection only counts them again. */
	private contents = new Map<string, Promise<DeckContents>>();
	private listeners = new Set<() => void>();
	private updateSoon = debounce(() => void this.update(), 800, true);
	private notifySoon = debounce(() => this.notify(), 800, true);

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** Follow the notes in the vault. */
	watch(): void {
		const { app } = this.plugin;
		this.plugin.registerEvent(app.metadataCache.on("changed", (file) => this.noteChanged(file)));
		this.plugin.registerEvent(
			app.vault.on("delete", (file) => {
				if (!(file instanceof TFile)) return;
				this.changed.delete(file);
				if (this.notes.delete(file)) this.notifySoon();
			})
		);
		// A deck is named after its note, and the note can move in or out of the collection folder.
		this.plugin.registerEvent(app.vault.on("rename", () => this.notifySoon()));
		this.plugin.register(() => {
			this.updateSoon.cancel();
			this.notifySoon.cancel();
		});
	}

	/** Call `listener` when the decks or the cards you own change. Returns a function that ends it. */
	onChange(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	/** A note was saved: read it again on the next use, or once it stays unchanged for a moment if a deck is shown. */
	noteChanged(file: TFile): void {
		this.changed.add(file);
		if (this.listeners.size && this.plugin.collection.getCandidateFiles().includes(file)) this.updateSoon();
	}

	/** Start over, for changed settings or a cleared cache. */
	reset(): void {
		this.notes.clear();
		this.loaded = false;
		this.contents.clear();
		this.notifySoon();
	}

	/** Read `file` and the other changed notes now. Listeners hear of it if decks or cards in them differ. */
	async update(file?: TFile): Promise<void> {
		if (file) this.changed.add(file);
		await this.load();
		if (!this.differs) return;
		this.differs = false;
		this.notify();
	}

	/** Every deck, by name. */
	async decks(): Promise<ListedDeck[]> {
		return (await this.load()).decks;
	}

	/** Every deck with its cards looked up, by name, or only the built ones. */
	async loadDecks(builtOnly: boolean): Promise<LoadedDeck[]> {
		return this.loadCards((await this.decks()).filter((d) => d.built || !builtOnly));
	}

	/** Compare a deck with the cards you own that no other built deck uses; null when the deck is gone. */
	async count({ file, index, seen }: DeckPlace): Promise<{ listed: ListedDeck; deck: Deck } | null> {
		const { decks, owned } = await this.load();
		const inNote = decks.filter((d) => d.file === file).sort((a, b) => a.index - b.index);
		const listed = inNote[findDeck(inNote.map((d) => d.list), index, seen)];
		return listed ? { listed, deck: await this.countAmong(decks, listed, owned) } : null;
	}

	/**
	 * Like {@link count}, for the block that is number `index` in the note at
	 * `path`, or -1 if that isn't known. It can show an edit that isn't saved
	 * yet, and be in a note outside the collection folder.
	 */
	async countBlock(list: string, path: string, index: number): Promise<Deck> {
		const { decks, owned } = await this.load();
		const inNote = decks.filter((d) => d.file.path === path);
		const same = inNote.filter((d) => sameList(d.list, list));
		const listed = same.find((d) => d.index === index) ?? same[0] ?? inNote.find((d) => d.index === index);
		const block = listed ? { ...listed, list } : { name: "", list, built: false };
		return this.countAmong(decks.map((d) => (d === listed ? block : d)), block, owned);
	}

	private async countAmong(decks: NamedDeck[], deck: NamedDeck, owned: OwnedCard[]): Promise<Deck> {
		const built = decks.filter((d) => d.built);
		const loaded = await this.loadCards(built);
		return countDeck(deck.built ? loaded[built.indexOf(deck)] : (await this.loadCards([deck]))[0], loaded, owned);
	}

	private loadCards(decks: NamedDeck[]): Promise<LoadedDeck[]> {
		return mapParallel(decks, DECKS_AT_ONCE, async ({ name, list, built }) => ({
			name,
			built,
			contents: await this.lookUp(list),
		}));
	}

	private lookUp(list: string): Promise<DeckContents> {
		const known = this.contents.get(list);
		if (known) return known;
		const contents = this.plugin.decks.lookUp(list);
		this.contents.set(list, contents);
		const forget = (): void => {
			if (this.contents.get(list) === contents) this.contents.delete(list);
		};
		// Looking up again later can find more.
		contents.then((c) => c.incomplete && forget(), forget);
		if (this.contents.size > MAX_LOADED) this.contents.delete([...this.contents.keys()][0]);
		return contents;
	}

	private load(): Promise<{ decks: ListedDeck[]; owned: OwnedCard[] }> {
		return this.inOrder(async () => {
			const decks: ListedDeck[] = [];
			const owned: OwnedCard[] = [];
			for (const file of this.plugin.collection.getCandidateFiles()) {
				const facts = await this.factsOf(file);
				owned.push(...facts.owned);
				for (const [index, list] of facts.lists.entries()) {
					const name = index ? `${file.basename} (${index + 1})` : file.basename;
					decks.push({ file, index, name, list, built: facts.built, seen: { list, decks: facts.lists.length } });
				}
			}
			this.loaded = true;
			const order = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });
			decks.sort((a, b) => order(a.name, b.name) || order(a.file.path, b.file.path));
			return { decks, owned };
		});
	}

	/** What a note says, as known unless it has changed. */
	private async factsOf(file: TFile): Promise<NoteFacts> {
		const known = this.notes.get(file);
		if (known && !this.changed.has(file)) return known;
		const changed = this.changed.delete(file);
		let facts: NoteFacts;
		try {
			facts = await this.read(file);
		} catch (err) {
			// One note that can't be read, say because it isn't synced yet, must not hide every deck.
			console.error(`[pokemon-collection] failed to read ${file.path}`, err);
			this.changed.add(file);
			return known ?? NO_FACTS;
		}
		// A new note can be read here before Obsidian says that it changed.
		if ((changed || this.loaded) && JSON.stringify(facts) !== JSON.stringify(known ?? NO_FACTS)) this.differs = true;
		this.notes.set(file, facts);
		return facts;
	}

	private async read(file: TFile): Promise<NoteFacts> {
		const { app, collection, markdown } = this.plugin;
		const content = await app.vault.cachedRead(file);
		const lists = deckListsIn(content);
		const rows = collection.listTypeOf(file) === "collection" ? markdown.parseEntries(content) : [];
		return {
			lists,
			built: lists.length > 0 && isBuilt(content),
			owned: rows.map(({ id, setName, number, language, quantity, location }) => ({
				id,
				setName,
				number,
				language,
				quantity,
				location,
			})),
		};
	}

	private inOrder<T>(task: () => Promise<T>): Promise<T> {
		const next = this.reading.then(task);
		this.reading = next.catch(() => undefined);
		return next;
	}

	private notify(): void {
		for (const listener of [...this.listeners]) listener();
	}
}
