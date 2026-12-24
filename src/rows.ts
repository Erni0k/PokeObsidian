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

/**
 * `entries` without the copies in `moved`; copies added to a row since then
 * stay. If a card has several rows, those with the location of the moved one
 * go first.
 */
export function withoutRows(entries: CollectionEntry[], moved: CollectionEntry[]): CollectionEntry[] {
	const rows = new Map<string, CollectionEntry[]>();
	for (const e of moved) rows.set(rowId(e), []);
	for (const e of entries) rows.get(rowId(e))?.push(e);

	const left = new Map<CollectionEntry, number>();
	for (const e of [...rows.values()].flat()) left.set(e, e.quantity);
	for (const m of moved) {
		const elsewhere = (e: CollectionEntry): number => Number(e.location !== m.location);
		const same = [...(rows.get(rowId(m)) ?? [])].sort((a, b) => elsewhere(a) - elsewhere(b));
		let copies = m.quantity;
		for (const e of same) {
			const before = left.get(e) ?? 0;
			const taken = Math.min(copies, before);
			left.set(e, before - taken);
			copies -= taken;
		}
	}
	return entries.flatMap((e) => {
		const quantity = left.get(e);
		if (quantity === undefined) return [e];
		return quantity ? [{ ...e, quantity }] : [];
	});
}
