import type { TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CollectionEntry } from "../types";
import { cleanLocation } from "../location";
import { rowId } from "../rows";

/** A row of a note's table. */
export interface PickedRow {
	/** Its position in the table. */
	index: number;
	card: CollectionEntry;
}

/** Which cards of a note get a location: one row, those without a location, or all. */
export type LocationTarget = PickedRow | "empty" | "all";

/** Set the location of cards in a note, or clear it if `location` is empty. Returns how many cards it was set for. */
export async function setLocation(
	{ markdown: md, writer }: PokemonCollectionPlugin,
	file: TFile,
	location: string,
	target: LocationTarget
): Promise<number> {
	const place = cleanLocation(location);
	let changed = 0;
	await writer.enqueue(() =>
		writer.modify(file, (content) => {
			const entries = md.parseEntries(content);
			const targets = new Set(targetRows(entries, target));
			changed = targets.size;
			const next = entries.map((e) => (targets.has(e) ? { ...e, location: place } : e));
			return md.replaceSection(content, md.autoSort(next)) ?? content;
		})
	);
	return changed;
}

function targetRows(entries: CollectionEntry[], target: LocationTarget): CollectionEntry[] {
	if (target === "all") return entries;
	if (target === "empty") return entries.filter((e) => !e.location);
	// The note may have changed since the row was picked, and a card can have several rows.
	const { index, card } = target;
	const rows = entries.filter((e) => rowId(e) === rowId(card) && e.location === card.location);
	if (rows.includes(entries[index])) return [entries[index]];
	if (rows.length !== 1) throw new Error("the table has changed, try again");
	return rows;
}
