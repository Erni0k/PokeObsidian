/** English language names → language labels. */
const LANG_NAMES: Record<string, string> = {
	english: "EN",
	french: "FR",
	german: "DE",
	spanish: "ES",
	italian: "IT",
	portuguese: "PT",
	"brazilian portuguese": "PT-BR",
	dutch: "NL",
	polish: "PL",
	russian: "RU",
	japanese: "JA",
	korean: "KO",
	"simplified chinese": "ZH-CN",
	"s-chinese": "ZH-CN",
	"traditional chinese": "ZH-TW",
	"t-chinese": "ZH-TW",
	chinese: "ZH-TW",
	indonesian: "ID",
	thai: "TH",
	jp: "JA",
};
/** Cardmarket's numeric language ids. */
const CM_LANG_IDS: Record<string, string> = {
	"1": "EN",
	"2": "FR",
	"3": "DE",
	"4": "ES",
	"5": "IT",
	"6": "ZH-CN",
	"7": "JA",
	"8": "PT",
	"9": "RU",
	"10": "KO",
	"11": "ZH-TW",
};

/** Language label for a code or name ("german" → "DE"). */
export function langLabel(raw: string, fallback: string): string {
	const t = raw.trim();
	if (!t) return fallback;
	const lc = t.toLowerCase();
	return LANG_NAMES[lc] ?? CM_LANG_IDS[lc] ?? t.toUpperCase();
}

/** Label of `raw` if it is another language than `usual`, else "". */
export function otherLanguage(raw: string, usual: string): string {
	const label = langLabel(raw, "");
	return label === langLabel(usual, "EN") ? "" : label;
}
