import type { CollectionEntry } from "./types";
import { langLabel } from "./language";

/**
 * What makes two rows the same card: the key and the language, since a card
 * can have the same TCGdex id, and so the same key, in several languages.
 */
export function rowIdentity(e: CollectionEntry): string {
	return `${e.key}\n${langLabel(e.language, "")}`;
}

/**
 * Identifies a row to move, stricter than {@link rowIdentity}: the key of a
 * card without a TCGdex id lacks the number, and a layout can sort by the set
 * name.
 */
export function rowId(e: CollectionEntry): string {
	return JSON.stringify([e.key, e.language, e.setName, e.number]);
}

/** `entries` without the copies in `moved`; copies added to a row since then stay. */
export function withoutRows(entries: CollectionEntry[], moved: CollectionEntry[]): CollectionEntry[] {
	const left = new Map<string, number>();
	for (const e of moved) left.set(rowId(e), (left.get(rowId(e)) ?? 0) + e.quantity);
	return entries.flatMap((e) => {
		const copies = left.get(rowId(e));
		if (copies === undefined) return [e];
		left.set(rowId(e), Math.max(0, copies - e.quantity));
		return e.quantity > copies ? [{ ...e, quantity: e.quantity - copies }] : [];
	});
}
