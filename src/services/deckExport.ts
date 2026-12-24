/** Writes decks and single cards in the format of TCG Live. */
import type PokemonCollectionPlugin from "../main";
import { DECK_SECTIONS, DeckContents, DeckEntry } from "../deck";
import { DeckLineError, FoundLine, isGameOnlyCode, isTcgLiveLine, parseDeckList, tcgLiveNumber } from "../deckList";
import { withEnergySymbol } from "../gameText";
import { mapParallel, REQUESTS_AT_ONCE } from "../parallel";
import type { FoundCard } from "./CardEquivalenceService";

export interface DeckExport {
	/** Empty when no line could be written. */
	text: string;
	copies: number;
	/** Lines that are not in the text, and why. */
	leftOut: DeckLineError[];
	/** Messages about lines whose version, or whole card, was not found. */
	notes: string[];
}

/** "Dreepy TWM 128" for a card id, or why TCG Live's format has no such line. */
export async function tcgLivePrint(
	{ api, decks }: PokemonCollectionPlugin,
	id: string,
	{ name, category, basicEnergy }: Pick<FoundCard, "name" | "category" | "basicEnergy">
): Promise<{ print: string } | { reason: string }> {
	const setId = api.setIdFromCardId(id);
	const set = await api.getSet(setId, "en");
	if (!set) return { reason: "its set could not be loaded, check your connection" };
	const localId = id.slice(setId.length + 1);
	const known = tcgLiveNumber(setId, localId, set.abbreviation?.official);
	const liveName = (basicEnergy ? "Basic " : "") + (category === "Energy" ? withEnergySymbol(name) : name);
	const print = known && `${liveName} ${known.code} ${known.number}`;
	// Two sets can share a code, and not every number fits the format.
	if (print && (await decks.linesOf({ id, name, localId }, parseDeckList(`1 ${print}`).lines)).length) return { print };
	return { reason: "TCG Live has no code for its set and number" };
}

/** A line of the list in its new form, or why it has none. */
type WrittenLine = Pick<DeckLineError, "line" | "text"> & { category?: string; note?: string } & (
		| { written: string }
		| { reason: string }
	);

async function writeLine(plugin: PokemonCollectionPlugin, card: DeckEntry, line: FoundLine): Promise<WrittenLine> {
	const from = { line: line.line, text: line.text, category: card.category };
	if (!line.id && isTcgLiveLine(line.text)) {
		// The print can't be looked up, but the code is right for TCG Live.
		const gameOnly = "code" in line.set && isGameOnlyCode(line.set.code);
		return { ...from, written: line.text, note: gameOnly ? undefined : asWritten(line, "version") };
	}
	const result = await tcgLivePrint(plugin, line.id ?? card.versions[0].id, card);
	if ("reason" in result) return { ...from, reason: result.reason };
	const written = `${line.count} ${result.print}${line.foil ? " PH" : ""}`;
	return { ...from, written, note: line.id ? undefined : `Line ${line.line} copied as “${written}”: version not found.` };
}

const asWritten = ({ line, text }: Pick<DeckLineError, "line" | "text">, missing: string): string =>
	`Line ${line} copied as written, “${text}”: ${missing} not found.`;

/** A deck as TCG Live exports it. Its headings count lines, not copies. */
export async function exportDeck(plugin: PokemonCollectionPlugin, { cards, errors }: DeckContents): Promise<DeckExport> {
	const found = cards.flatMap((card) => card.lines.map((line) => ({ card, line })));
	const lines: WrittenLine[] = [
		...(await mapParallel(found, REQUESTS_AT_ONCE, ({ card, line }) => writeLine(plugin, card, line))),
		...errors.map((e) => (isTcgLiveLine(e.text) ? { line: e.line, text: e.text, written: e.text, note: asWritten(e, "card") } : e)),
	].sort((a, b) => a.line - b.line);

	const textOf = (category?: string): string[] =>
		lines.flatMap((l) => ("written" in l && l.category === category ? [l.written] : []));
	const sections = DECK_SECTIONS.flatMap(({ category, title }) => {
		const texts = textOf(category);
		return texts.length ? [[`${title}: ${texts.length}`, ...texts].join("\n")] : [];
	});
	const uncategorized = textOf();
	if (uncategorized.length) sections.push(uncategorized.join("\n"));

	const copies = parseDeckList(sections.join("\n")).lines.reduce((sum, l) => sum + l.count, 0);
	return {
		text: copies ? [...sections, `Total Cards: ${copies}\n`].join("\n\n") : "",
		copies,
		leftOut: lines.flatMap((l) => ("reason" in l ? [{ line: l.line, text: l.text, reason: l.reason }] : [])),
		notes: lines.flatMap((l) => l.note ?? []),
	};
}
