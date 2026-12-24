/** Finds and edits the deck lists in a note's text: its ```pokemon-deck blocks. */
import { propertiesOf, withProperty } from "./notes";

const BLOCK = "pokemon-deck";
/** Property of a note whose decks are built. */
const BUILT = "pokemon-deck-built";

/** An opening code fence: what precedes it (quote or list markers), the fence and the language. */
const FENCE = /^((?:[ \t]*>)*[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)?)(`{3,}|~{3,})[ \t]*([^`]*)$/;

const quoteDepth = (text: string): number => text.match(/^(?:[ \t]*>)*/)?.[0].replace(/[^>]/g, "").length ?? 0;

/** The lines between the fences of a block. */
interface DeckBlock {
	/** Indexes of the first line of the list and of the one after its last. */
	start: number;
	end: number;
	/** What every line of the list starts with, when the block is in a quote or a list. */
	prefix: string;
	list: string[];
}

function findBlocks(lines: string[]): DeckBlock[] {
	const blocks: DeckBlock[] = [];
	for (let i = 0; i < lines.length; i++) {
		const fence = lines[i].trimEnd().match(FENCE);
		if (!fence) continue;
		const [, marker, ticks, language] = fence;
		const prefix = marker.replace(/[^>\s]/g, " ");
		const depth = quoteDepth(prefix);
		const content = (line: string): string => {
			const text = line.replace(/\r$/, "");
			if (text.startsWith(prefix)) return text.slice(prefix.length);
			return depth ? text.replace(/^(?:[ \t]*>)*[ \t]?/, "") : text;
		};
		const closes = (line: string): boolean => {
			const text = content(line).trim();
			return text.length >= ticks.length && text === ticks[0].repeat(text.length);
		};
		// Also skips the content of other code blocks, which can show a deck block as an example.
		const start = i + 1;
		let end = start;
		while (end < lines.length && quoteDepth(lines[end]) >= depth && !closes(lines[end])) end++;
		if (language.split(/\s/)[0] === BLOCK) {
			blocks.push({ start, end, prefix, list: lines.slice(start, end).map(content) });
		}
		i = end;
	}
	return blocks;
}

/** The deck lists in a note, in order. */
export function deckListsIn(content: string): string[] {
	return findBlocks(content.split("\n")).map((block) => block.list.join("\n"));
}

/** Which of a note's decks a block with this `list` between two lines is; -1 if none is there. */
export function deckIndexAt(content: string, from: number, to: number, list: string): number {
	const blocks = findBlocks(content.split("\n"));
	const between = blocks.filter((b) => b.start > from && b.start <= to + 1);
	return blocks.indexOf(between.find((b) => sameList(b.list.join("\n"), list)) ?? between[0]);
}

export const sameList = (a: string, b: string): boolean => a.trim() === b.trim();

/** What was known of a deck when it was last read. */
export interface SeenDeck {
	list: string;
	/** How many decks its note had. */
	decks: number;
}

/**
 * Where the deck that was number `index` is among a note's `lists` now, or -1
 * if it is gone. While the note has as many decks as before, it is still that
 * number: its list can have changed, and another deck can have the same one.
 */
export function findDeck(lists: string[], index: number, seen?: SeenDeck): number {
	if (!seen || lists.length === seen.decks) return index < lists.length ? index : -1;
	const isDeck = (list: string | undefined): boolean => list !== undefined && sameList(list, seen.list);
	return isDeck(lists[index]) ? index : lists.findIndex(isDeck);
}

/** Edit one of a note's deck lists. Lines the edit doesn't change, and the rest of the note, stay as they are. */
export function editDeckList(content: string, index: number, edit: (list: string) => string): string {
	const lines = content.split("\n");
	const block = findBlocks(lines)[index];
	if (!block) throw new Error("the note no longer has this deck");
	const before = block.list;
	const after = edit(before.join("\n")).split("\n");
	const shorter = Math.min(before.length, after.length);
	let head = 0;
	while (head < shorter && before[head] === after[head]) head++;
	let tail = 0;
	while (tail < shorter - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
	const eol = lines[block.start - 1].endsWith("\r") ? "\r" : "";
	const changed = after.slice(head, after.length - tail).map((line) => block.prefix + line + eol);
	lines.splice(block.start + head, before.length - head - tail, ...changed);
	return lines.join("\n");
}

/** Whether a note's decks are marked as built. */
export function isBuilt(content: string): boolean {
	const value = propertiesOf(content)?.[BUILT];
	return String(value).toLowerCase() === "true";
}

/** Mark a note's decks as built or not. */
export function withBuilt(content: string, built: boolean): string {
	if (isBuilt(content) === built) return content;
	const changed = withProperty(content, BUILT, String(built));
	if (isBuilt(changed) !== built) throw new Error("its properties can't be read");
	return changed;
}
