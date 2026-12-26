import { withEnergyNames } from "./gameText";

/** A card line of a deck list. */
export interface DeckLine {
	/** Line number in the list, from 1. */
	line: number;
	text: string;
	count: number;
	/** The name as written, with energy symbols in words. */
	name: string;
	/** A TCGdex set id, or the code printed on the card ("TWM") when only that is known. */
	set: { id: string } | { code: string };
	number: string;
	/** Whether the line asks for the parallel holo. */
	foil: boolean;
}

/** A card line whose card was looked up. */
export interface FoundLine extends DeckLine {
	/** TCGdex id of exactly this print; undefined when the card was found by its name only. */
	id?: string;
}

/** A line that can't be counted, and why. */
export interface DeckLineError {
	line: number;
	text: string;
	reason: string;
}

export interface DeckList {
	lines: DeckLine[];
	errors: DeckLineError[];
}

/** The most copies a line can have. */
const MAX_COPIES = 99;

/**
 * "4 Dreepy TWM 128", as TCG Live exports it; "PH" at the end marks a parallel
 * holo. Basic energy can have "Energy" for a set: "3 Basic {R} Energy Energy 10".
 */
const TCG_LIVE_LINE = /^([1-9]\d?) (.+) (\d*[A-Z][A-Z0-9-]+|\d+[A-Z]|Energy) ([A-Z]*\d+[a-z]?)( PH)?$/;
/** "4 Dreepy sv6-128", as PokemonCard.io exports it. */
const CARD_ID_LINE = /^([1-9]\d?) (.+) (\d*[a-z][a-z0-9.]*)-([A-Za-z]*\d+[a-z]?)$/;
/** "Trainer: 35", "Énergie : 3" and "Total Cards: 60", in any language. */
const HEADING = /^\D+: ?\d+$/;
const COMMENT = /^(\/\/|#)/;

interface TcgLiveSet {
	id: string;
	/** What TCGdex puts before the card number. */
	prefix?: string;
	/** The code belongs to another set up to this number, and TCGdex counts from 1 after it. */
	after?: number;
}

/** TCG Live codes that TCGdex lacks, has for two sets or numbers in another way. */
const TCG_LIVE_SETS: Record<string, TcgLiveSet> = {
	"PR-SV": { id: "svp" },
	"PR-SW": { id: "swshp", prefix: "SWSH" },
	"PR-SM": { id: "smp", prefix: "SM" },
	"PR-XY": { id: "xyp", prefix: "XY" },
	"PR-BLW": { id: "bwp", prefix: "BW" },
	EPO: { id: "bw2" },
	"30C": { id: "30th" },
	"BRS-TG": { id: "swsh9tg", prefix: "TG" },
	"ASR-TG": { id: "swsh10tg", prefix: "TG" },
	"LOR-TG": { id: "swsh11tg", prefix: "TG" },
	"SIT-TG": { id: "swsh12tg", prefix: "TG" },
	"CRZ-GG": { id: "swsh12.5gg", prefix: "GG" },
	"CEL-CC": { id: "cel25cc", prefix: "CC" },
	"LTR-RC": { id: "bw11", prefix: "RC" },
	"GEN-RC": { id: "g1", prefix: "RC" },
	HIF: { id: "sma", prefix: "SV", after: 69 },
	SHF: { id: "swsh4.5sv", prefix: "SV", after: 73 },
};

/**
 * Sets whose cards numbered with these letters are a set of their own on
 * TCGdex, for lists that number them as on the card: "BRS TG12" is "swsh9tg-TG12".
 */
const SUBSETS: Record<string, { letters: string; id: string }> = {
	sm115: { letters: "SV", id: "sma" },
	"swsh4.5": { letters: "SV", id: "swsh4.5sv" },
	swsh9: { letters: "TG", id: "swsh9tg" },
	swsh10: { letters: "TG", id: "swsh10tg" },
	swsh11: { letters: "TG", id: "swsh11tg" },
	swsh12: { letters: "TG", id: "swsh12tg" },
	"swsh12.5": { letters: "GG", id: "swsh12.5gg" },
};

/** Set ids of PokemonCard.io that follow no rule. */
const POKEMONCARD_IO_SETS: Record<string, string> = {
	pgo: "swsh10.5",
	zsv10pt5: "sv10.5b",
	rsv10pt5: "sv10.5w",
	me55: "30th",
};

/** TCGdex's id of a PokemonCard.io set: "sv6" is "sv06", "me2pt5" is "me02.5", "swsh45" is "swsh4.5". */
function tcgdexSetId(id: string): string {
	return (
		POKEMONCARD_IO_SETS[id] ??
		id
			.replace(/pt(\d)/, ".$1")
			.replace(/^(swsh|sm)(\d)5(?!\d)/, "$1$2.5")
			.replace(/^(sv|me)(?=\d(?!\d))/, "$&0")
	);
}

/** The TCGdex set that has the card `number` of the set `id`. */
export function setWithNumber(id: string, number: string): string {
	const subset = SUBSETS[id];
	return subset && number.startsWith(subset.letters) ? subset.id : id;
}

/** The set and number of a card on TCGdex, from the ones TCG Live uses. */
export function tcgdexPrint(code: string, number: string): Pick<DeckLine, "set" | "number"> {
	const known = TCG_LIVE_SETS[code];
	// Not `<=`: a number with letters ("SV12") is the other set's too.
	if (!known || (known.after && !(Number(number) > known.after))) return { set: { code }, number };
	const ownNumber = known.after ? String(Number(number) - known.after) : number;
	return { set: { id: known.id }, number: /^\d/.test(number) ? `${known.prefix ?? ""}${ownNumber}` : number };
}

/**
 * The set code and number TCG Live has for a TCGdex card, the reverse of
 * {@link tcgdexPrint}. `official` is the code TCGdex has for the set.
 */
export function tcgLiveNumber(
	setId: string,
	number: string,
	official: string | undefined
): { code: string; number: string } | undefined {
	const known = Object.entries(TCG_LIVE_SETS).find(([, s]) => s.id === setId && number.startsWith(s.prefix ?? ""));
	if (!known) return official ? { code: official, number: withoutZeros(number) } : undefined;
	const [code, { prefix = "", after }] = known;
	const ownNumber = withoutZeros(number.slice(prefix.length));
	return { code, number: after ? String(Number(ownNumber) + after) : ownNumber };
}

const withoutZeros = (number: string): string => number.replace(/^0+(?=\d)/, "");

function matchTcgLive(text: string): RegExpMatchArray | null {
	const match = text.match(TCG_LIVE_LINE);
	// "3 Double Colorless Energy 10" has no set.
	return match?.[3] === "Energy" && !match[2].endsWith(" Energy") ? null : match;
}

/** Whether a line is a card line in the format of TCG Live. */
export const isTcgLiveLine = (text: string): boolean => !!matchTcgLive(text);

/** Whether only TCG Live has this set code, for some promos ("SWSHALT") or basic energy. */
export const isGameOnlyCode = (code: string): boolean => code.endsWith("ALT") || code === "Energy";

/** What a card line says besides the number of copies. */
export const printText = (text: string): string => text.replace(/^\d+ /, "");

/** Where `line` is in the list now; its position and number of copies may have changed. Throws when it is gone. */
function findLine(source: string, line: DeckLine): DeckLine {
	const same = parseDeckList(source).lines.filter((l) => printText(l.text) === printText(line.text));
	const found = same.find((l) => l.line === line.line) ?? same[0];
	if (!found) throw new Error(`the deck no longer has the line “${line.text}”`);
	return found;
}

/** Add `change` copies to a card line, which keeps at least one. Throws when that is too many. */
export function changeCopies(source: string, line: DeckLine, change: number): string {
	const found = findLine(source, line);
	const count = Math.max(1, found.count + change);
	if (count > MAX_COPIES) throw new Error(`a line can't have more than ${MAX_COPIES} copies`);
	const rows = source.split("\n");
	rows[found.line - 1] = rows[found.line - 1].replace(/\d+/, String(count));
	return rows.join("\n");
}

export function removeLine(source: string, line: DeckLine): string {
	const rows = source.split("\n");
	rows.splice(findLine(source, line).line - 1, 1);
	return rows.join("\n");
}

/** Add a line after the last one that `isPeer` picks, or else after the last card line. */
export function addLine(source: string, text: string, isPeer: (line: DeckLine) => boolean): string {
	if (!source.trim()) return text;
	const { lines } = parseDeckList(source);
	const peers = lines.filter(isPeer);
	const after = (peers.length ? peers : lines).pop()?.line;
	const rows = source.split("\n");
	rows.splice(after ?? source.trimEnd().split("\n").length, 0, text);
	return rows.join("\n");
}

/** Read a deck list exported from TCG Live or PokemonCard.io. */
export function parseDeckList(source: string): DeckList {
	const list: DeckList = { lines: [], errors: [] };
	for (const [i, raw] of source.split(/\r?\n/).entries()) {
		const text = raw.replace(/\s+/g, " ").trim();
		if (!text || COMMENT.test(text) || HEADING.test(text)) continue;
		const live = matchTcgLive(text);
		const match = live ?? text.match(CARD_ID_LINE);
		if (!match) {
			list.errors.push({ line: i + 1, text, reason: "not a card line like “4 Dreepy TWM 128”" });
			continue;
		}
		const [, count, name, set, number] = match;
		list.lines.push({
			line: i + 1,
			text,
			count: Number(count),
			name: withEnergyNames(name),
			foil: !!live?.[5],
			...(live ? tcgdexPrint(set, number) : { set: { id: tcgdexSetId(set) }, number }),
		});
	}
	return list;
}
