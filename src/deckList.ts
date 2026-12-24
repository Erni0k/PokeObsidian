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

/** "4 Dreepy TWM 128", as TCG Live exports it; "PH" at the end marks a parallel holo. */
const TCG_LIVE_LINE = /^([1-9]\d?) (.+) (\d*[A-Z][A-Z0-9-]+|\d+[A-Z]) ([A-Z]*\d+[a-z]?)(?: PH)?$/;
/** "4 Dreepy sv6-128", as PokemonCard.io exports it. */
const CARD_ID_LINE = /^([1-9]\d?) (.+) ([a-z][a-z0-9.]*)-([A-Za-z]*\d+[a-z]?)$/;
/** "Trainer: 35", "Énergie : 3" and "Total Cards: 60", in any language. */
const HEADING = /^\D+: ?\d+$/;
const COMMENT = /^(\/\/|#)/;

/** TCG Live codes that TCGdex lacks or has for two sets. `prefix` is what TCGdex puts before the card number. */
const TCG_LIVE_SETS: Record<string, { id: string; prefix?: string }> = {
	"PR-SV": { id: "svp" },
	"PR-SW": { id: "swshp", prefix: "SWSH" },
	"PR-SM": { id: "smp", prefix: "SM" },
	"PR-XY": { id: "xyp", prefix: "XY" },
	"PR-BLW": { id: "bwp", prefix: "BW" },
	EPO: { id: "bw2" },
	"30C": { id: "30th" },
};

/** Sets whose cards numbered with these letters are a set of their own on TCGdex: "BRS TG12" is "swsh9tg-TG12". */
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

function tcgLivePrint(code: string, number: string): Pick<DeckLine, "set" | "number"> {
	const known = TCG_LIVE_SETS[code];
	if (!known) return { set: { code }, number };
	return { set: { id: known.id }, number: /^\d/.test(number) ? `${known.prefix ?? ""}${number}` : number };
}

/** Read a deck list exported from TCG Live or PokemonCard.io. */
export function parseDeckList(source: string): DeckList {
	const list: DeckList = { lines: [], errors: [] };
	for (const [i, raw] of source.split(/\r?\n/).entries()) {
		const text = raw.replace(/\s+/g, " ").trim();
		if (!text || COMMENT.test(text) || HEADING.test(text)) continue;
		const live = text.match(TCG_LIVE_LINE);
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
			...(live ? tcgLivePrint(set, number) : { set: { id: tcgdexSetId(set) }, number }),
		});
	}
	return list;
}
