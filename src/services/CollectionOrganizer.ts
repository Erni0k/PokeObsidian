import type { TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CachedCardMeta, CardKey, CollectionEntry } from "../types";
import { cardNotePath } from "../cardLayout";
import { langLabel } from "../language";
import { findNote } from "../notes";
import { isTcgdexId } from "./ApiService";
import type { NoteEntries } from "./CollectionService";

/** Rarities looked up at the same time. */
const CONCURRENCY = 4;

type OnProgress = (done: number, total: number) => void;

/** Rows that go from one note to another. */
export interface CardMove {
	from: TFile;
	/** Path of the note the cards belong in. */
	to: string;
	isNew: boolean;
	/** The rows to move, by {@link rowId}. */
	rows: Set<string>;
	cards: number;
}

/** The note a layout picks. */
interface Target {
	path: string;
	exists: boolean;
	/** Whether it must not get cards you own. */
	blocked: boolean;
}

type CollectionNote = Pick<NoteEntries, "file" | "entries">;

/** What organizing the collection would do. */
export interface OrganizePlan {
	/** Collection notes that were read. */
	notes: number;
	moves: CardMove[];
	cards: number;
	/** Cards that stay because the note they belong in isn't a collection note, per such note. */
	blocked: Map<string, number>;
	/** Cards that count as having no rarity because TCGdex didn't give one. */
	unknownRarity: number;
}

export interface OrganizeResult {
	moved: number;
	/** Cards in all collection notes before and after. */
	before: number;
	/** Undefined if the notes could not be read afterwards. */
	after?: number;
	/** What went wrong, one message per failed move. */
	failures: string[];
}

/**
 * Identity of a row, stricter than its key: a card has the same key in
 * several languages, the key of a card without a TCGdex id lacks the number,
 * and a layout can sort by the set name.
 */
function rowId(e: CollectionEntry): string {
	return JSON.stringify([e.key, e.language, e.setName, e.number]);
}

function countCards(entries: CollectionEntry[]): number {
	return entries.reduce((n, e) => n + e.quantity, 0);
}

/** `entries` without the copies in `moved`; copies added to a row since then stay. */
function withoutRows(entries: CollectionEntry[], moved: CollectionEntry[]): CollectionEntry[] {
	const left = new Map<string, number>();
	for (const e of moved) left.set(rowId(e), (left.get(rowId(e)) ?? 0) + e.quantity);
	return entries.flatMap((e) => {
		const copies = left.get(rowId(e));
		if (copies === undefined) return [e];
		left.set(rowId(e), Math.max(0, copies - e.quantity));
		return e.quantity > copies ? [{ ...e, quantity: e.quantity - copies }] : [];
	});
}

/** "1 card", "2 cards". */
export const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? "" : "s"}`;
/** A note's path as shown to the user. */
export const noteName = (path: string): string => path.replace(/\.md$/, "");
export const errorText = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** Sorts the cards already in collection notes into the notes a layout picks for them. */
export class CollectionOrganizer {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** Work out which cards go where, without changing anything. */
	async plan(
		template: string,
		onProgress: OnProgress,
		signal: AbortSignal
	): Promise<OrganizePlan> {
		const { cache, markdown, settings } = this.plugin;
		const notes = await this.collectionNotes();
		const byRarity = /\{rarity\}/i.test(template);
		if (byRarity) {
			await this.fetchRarities(notes.flatMap((n) => n.entries), onProgress, signal);
		}

		const targets = new Map<string, Target>();
		const moves = new Map<string, CardMove>();
		const blocked = new Map<string, number>();
		let unknownRarity = 0;
		for (const { file, entries } of notes) {
			for (const e of entries) {
				const rarity = cache.getMeta(markdown.printingKey(e))?.rarity;
				if (byRarity && !rarity && isTcgdexId(e.id)) unknownRarity += e.quantity;
				const path = cardNotePath(settings.collectionFolder, template, {
					setName: e.setName,
					rarity,
				});
				let target = targets.get(path.toLowerCase());
				if (!target) {
					target = await this.targetAt(path);
					targets.set(path.toLowerCase(), target);
				}
				if (target.path === file.path) continue;
				if (target.blocked) {
					blocked.set(target.path, (blocked.get(target.path) ?? 0) + e.quantity);
					continue;
				}
				const id = `${file.path}\n${target.path}`;
				let move = moves.get(id);
				if (!move) {
					move = { from: file, to: target.path, isNew: !target.exists, rows: new Set(), cards: 0 };
					moves.set(id, move);
				}
				move.rows.add(rowId(e));
				move.cards += e.quantity;
			}
		}
		const list = [...moves.values()];
		return {
			notes: notes.length,
			moves: list,
			cards: list.reduce((n, m) => n + m.cards, 0),
			blocked,
			unknownRarity,
		};
	}

	/** Carry out a plan. A move that fails is reported and the others go on. */
	run(plan: OrganizePlan, onProgress: OnProgress): Promise<OrganizeResult> {
		return this.plugin.writer.enqueue(async () => {
			const before = await this.countCollection();
			const failures: string[] = [];
			let moved = 0;
			let done = 0;
			for (const move of plan.moves) {
				onProgress(done, plan.cards);
				try {
					moved += await this.move(move);
				} catch (err) {
					console.error("[pokemon-collection] could not move cards", err);
					failures.push(errorText(err));
				}
				done += move.cards;
			}
			const after = await this.countCollection().catch(() => undefined);
			return { moved, before, after, failures };
		});
	}

	/**
	 * Move the planned rows that are still in the source note, with the
	 * quantity and price they have now. They are saved in the target before
	 * they leave the source, so stopping halfway can duplicate cards but never
	 * lose them. Returns the number of cards moved.
	 */
	private async move({ from, to, rows }: CardMove): Promise<number> {
		const { app, collection, markdown: md, writer } = this.plugin;
		const content = await writer.read(from);
		if (findNote(app.vault, to) === from || !collection.isCollectionNote(content)) return 0;
		const moving = md.parseEntries(content).filter((e) => rows.has(rowId(e)));
		if (!moving.length) return 0;
		const cards = countCards(moving);
		const remove = (c: string): string =>
			this.withTable(c, (entries) => withoutRows(entries, moving));
		try {
			// A source that can't be rewritten has to fail before the target is written.
			remove(content);
		} catch (err) {
			throw new Error(`${count(cards, "card")} stayed in ${noteName(from.path)}: ${errorText(err)}.`);
		}

		try {
			await writer.modifyOrCreate(to, (c) => {
				if (!collection.isCollectionNote(c)) throw new Error("it is a wishlist or trade list, or its properties can't be read");
				return this.withTable(c, (entries) =>
					md.autoSort(
						moving.reduce(
							(all, row) => md.upsert(all, row, row.quantity, (e) => rowId(e) === rowId(row)),
							entries
						)
					)
				);
			});
		} catch (err) {
			throw new Error(
				`${count(cards, "card")} stayed in ${noteName(from.path)}: could not write to ${noteName(to)} (${errorText(err)}).`
			);
		}
		try {
			await writer.modify(from, remove);
		} catch (err) {
			throw new Error(
				`${count(cards, "card")} copied to ${noteName(to)} but not removed from ${noteName(from.path)} (${errorText(err)}). Delete the copied rows from ${noteName(from.path)} before you organize again, or they will be counted twice.`
			);
		}
		return cards;
	}

	/** `content` with its rows changed; throws if the new table wouldn't read back the same. */
	private withTable(
		content: string,
		change: (entries: CollectionEntry[]) => CollectionEntry[]
	): string {
		const md = this.plugin.markdown;
		const entries = change(md.parseEntries(content));
		const next = md.putEntries(content, entries);
		const rowsOf = (list: CollectionEntry[]): string =>
			list.map((e) => `${rowId(e)}×${e.quantity}`).join("\n");
		if (rowsOf(md.parseEntries(next)) !== rowsOf(entries)) {
			throw new Error("its table is damaged, check the column headers and the start and end markers");
		}
		return next;
	}

	/** Every note of cards you own, as it is right now. */
	private async collectionNotes(): Promise<CollectionNote[]> {
		const { collection, markdown, writer } = this.plugin;
		const notes: CollectionNote[] = [];
		for (const file of collection.getCandidateFiles()) {
			const content = await writer.read(file);
			if (!markdown.hasSection(content) || !collection.isCollectionNote(content)) continue;
			notes.push({ file, entries: markdown.parseEntries(content) });
		}
		return notes;
	}

	private async countCollection(): Promise<number> {
		return countCards((await this.collectionNotes()).flatMap((n) => n.entries));
	}

	/** The note at `path`, which may not exist yet. */
	private async targetAt(path: string): Promise<Target> {
		const { app, collection, writer } = this.plugin;
		const note = findNote(app.vault, path);
		if (!note) return { path, exists: false, blocked: false };
		const blocked = !collection.isCollectionNote(await writer.read(note));
		return { path: note.path, exists: true, blocked };
	}

	/**
	 * Look up the rarities missing from the metadata cache on TCGdex, each in
	 * the row's language. They are kept there, so the cards don't go back to
	 * Unsorted when TCGdex can't be reached.
	 */
	private async fetchRarities(
		entries: CollectionEntry[],
		onProgress: OnProgress,
		signal: AbortSignal
	): Promise<void> {
		const { api, cache, markdown } = this.plugin;
		const missing = new Map<string, { id: string; lang: string; printings: Set<CardKey> }>();
		for (const e of entries) {
			const printing = markdown.printingKey(e);
			if (!isTcgdexId(e.id) || cache.getMeta(printing)?.rarity) continue;
			const lang = langLabel(e.language, "en").toLowerCase();
			const lookup = missing.get(`${lang}/${e.id}`);
			if (lookup) lookup.printings.add(printing);
			else missing.set(`${lang}/${e.id}`, { id: e.id, lang, printings: new Set([printing]) });
		}

		const lookups = [...missing.values()];
		const found: [CardKey, CachedCardMeta][] = [];
		let next = 0;
		let done = 0;
		const worker = async (): Promise<void> => {
			while (next < lookups.length && !signal.aborted) {
				const { id, lang, printings } = lookups[next++];
				const card = await api.getCard(id, lang);
				onProgress(++done, lookups.length);
				if (!card?.rarity) continue;
				for (const printing of printings) {
					const meta = cache.getMeta(printing) ?? {
						id,
						lang,
						name: card.name,
						setName: card.set?.name ?? "",
						setCode: card.set?.id ?? "",
						image: card.image,
					};
					found.push([printing, { ...meta, rarity: card.rarity }]);
				}
			}
		};
		await Promise.all(Array.from({ length: Math.min(CONCURRENCY, lookups.length) }, worker));
		if (found.length) await cache.putAllMeta(found);
	}
}
