import { ButtonComponent, Modal, Setting } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CardAdd } from "../types";
import { buildEntryFromCard } from "../services/buildEntry";
import { baseType, resolveVariant, variantOptions } from "../variants";
import { extractConditionGrade } from "../condition";
import { SUPPORTED_LANGUAGES } from "../settings";
import { addLocationField } from "./locationField";
import { CARD_NUMBER, GLUED_CODE, UNUSUAL_CODE } from "../setAndNumber";

/** A TCGdex language code as a whole word ("JA", "pt-br"), longest first. */
const LANG_TOKEN = new RegExp(
	`(?:^|\\s)(${[...SUPPORTED_LANGUAGES]
		.sort((a, b) => b.length - a.length)
		.join("|")})(?=\\s|$)`,
	"i"
);

interface BulkItem extends CardAdd {
	/** Set when the typed variant isn't one this card has (kept as custom), or the code and number fit another card too. */
	warning?: string;
}

/** Adds the resolved cards; returns the ones that were written to a note. */
export type BulkResolvedCallback = (items: CardAdd[]) => Promise<CardAdd[]>;

/** One parsed list line. */
export interface BulkLine {
	code: string;
	num: string;
	qty?: number;
	variant?: string;
	/** Condition token (NM, LP, MP, HP, DMG). */
	condition?: string;
	/** Grade token, normalized ("PSA 10"). */
	grade?: string;
	/** TCGdex language for this line ("ja"), overriding the modal's default. */
	lang?: string;
}

const SEPARATED_LINE = new RegExp(
	String.raw`^([A-Za-z][A-Za-z0-9.]{0,9}?|${UNUSUAL_CODE})[\s-]+(${CARD_NUMBER})(?=\s|$)(.*)$`
);
const GLUED_LINE = new RegExp(String.raw`^(${GLUED_CODE})(\d{1,4})(?=\s|$)(.*)$`);

/** Why a line could not be added. */
type Failure = { line: string; reason: string };

/**
 * Advice for a set code unknown in `lang`: the languages that do have it
 * (" — it exists in JA (ステラミラクル): add JA to the line, e.g. …") and,
 * for an unpadded id like "sv7", the padded one ("did you mean sv07?").
 */
export async function unknownSetHint(
	plugin: PokemonCollectionPlugin,
	p: BulkLine,
	lang: string
): Promise<string> {
	const tips: string[] = [];
	const elsewhere = await plugin.api.findSetElsewhere(p.code, lang);
	if (elsewhere.length) {
		const where = elsewhere.map((s) => `${s.lang.toUpperCase()} (${s.name})`).join(", ");
		const first = elsewhere[0].lang.toUpperCase();
		tips.push(`it exists in ${where}: add ${first} to the line, e.g. "${p.code} ${p.num} ${first}"`);
	}
	const padded = await plugin.api.paddedSetId(p.code, lang);
	if (padded) tips.push(`did you mean "${padded.id} ${p.num}" (${padded.name})?`);
	return tips.length ? ` — ${tips.join("; ")}` : "";
}

/**
 * Parse `CODE NUMBER [xQTY] [variant] [COND] [GRADE] [LANG]`, e.g. `DRI 062
 * x2 reverse LP`, `sv10-021 PSA10` or `sv7 055 JA`. Accepts "DRI 062",
 * "dri-062", "DRI062", "sv10-021"; quantity as "x2", "2x" or "×2" and a
 * language code anywhere after the number. Returns null for anything else.
 */
export function parseBulkLine(line: string): BulkLine | null {
	const separated = line.match(SEPARATED_LINE);
	// In "DRI062 x2" or "DRI062 PSA10" the second part is not the card number.
	const hasNumber = separated && !/^(x\d+|\d+x)$/i.test(separated[2]) && !extractConditionGrade(separated[2]).grade;
	const m = hasNumber ? separated : line.match(GLUED_LINE);
	if (!m) return null;
	let rest = m[3].trim();
	let qty: number | undefined;
	const qm = rest.match(/(?:^|\s)(?:[x×](\d+)|(\d+)[x×])(?=\s|$)/i);
	if (qm) {
		qty = Number.parseInt(qm[1] ?? qm[2], 10);
		rest = (rest.slice(0, qm.index) + rest.slice((qm.index ?? 0) + qm[0].length)).trim();
	}
	let lang: string | undefined;
	const lm = rest.match(LANG_TOKEN);
	if (lm) {
		lang = lm[1].toLowerCase();
		rest = (rest.slice(0, lm.index) + rest.slice((lm.index ?? 0) + lm[0].length)).trim();
	}
	const cg = extractConditionGrade(rest);
	rest = cg.rest;
	return {
		code: m[1],
		num: m[2],
		qty,
		variant: rest || undefined,
		condition: cg.condition,
		grade: cg.grade,
		lang,
	};
}

/**
 * Bulk importer: paste one card per line as `CODE NUMBER [xQTY] [variant]`
 * (e.g. `DRI 062 x2 reverse`). Each line is resolved against TCGdex; resolved
 * cards are inserted together and unresolved lines are reported.
 */
export class BulkAddModal extends Modal {
	private plugin: PokemonCollectionPlugin;
	private onResolved: BulkResolvedCallback;
	private text = "";
	/** Where all cards of the list are kept. */
	private location = "";
	private textarea!: HTMLTextAreaElement;
	private addButton?: ButtonComponent;
	private busy = false;

	constructor(plugin: PokemonCollectionPlugin, onResolved: BulkResolvedCallback) {
		super(plugin.app);
		this.plugin = plugin;
		this.onResolved = onResolved;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("pokemon-collection-modal");
		contentEl.createEl("h2", { text: "Bulk add cards" });
		contentEl.createEl("p", {
			cls: "pokemon-collection-hint",
			text: `One card per line: CODE NUMBER [xQTY] [variant] [condition] [grade] [language], e.g. DRI 062 x2 reverse LP, PAF 091 holo PSA10 or sv7 055 JA. Condition defaults to NM and language to ${(this.plugin.settings.preferredLanguage || "en").toUpperCase()}; graded cards get no automatic price. Lines starting with # are ignored.`,
		});

		const ta = contentEl.createEl("textarea", {
			cls: "pokemon-collection-bulk",
		});
		this.textarea = ta;
		ta.rows = 8;
		ta.placeholder = "DRI 062 x2 reverse\nsv10-021 LP\nPAF 091 holo PSA10\nsv7 055 JA";
		ta.addEventListener("input", () => (this.text = ta.value));

		addLocationField(contentEl, this.plugin, (v) => (this.location = v))?.setDesc(
			"Applies to every card in the list. Separate several places with a semicolon."
		);

		const status = contentEl.createDiv({ cls: "pokemon-collection-hint" });

		new Setting(contentEl)
			.addButton((b) => {
				this.addButton = b;
				b.setButtonText("Add all")
					.setCta()
					.onClick(() => void this.process(status));
			})
			.addButton((b) => b.setButtonText("Close").onClick(() => this.close()));
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private async process(status: HTMLElement): Promise<void> {
		if (this.busy) return; // no double submit
		const lang = this.plugin.settings.preferredLanguage || "en";
		const { location } = this;
		const lines = this.text
			.split(/\r?\n/)
			.map((l) => l.trim())
			.filter((l) => l && !l.startsWith("#"));
		if (!lines.length) return;

		this.busy = true;
		this.addButton?.setDisabled(true);
		const resolved: { line: string; item: BulkItem }[] = [];
		const added: BulkItem[] = [];
		const failures: Failure[] = [];
		try {
			for (let i = 0; i < lines.length; i++) {
				status.setText(`Resolving ${i + 1}/${lines.length}…`);
				const line = lines[i];
				const parsed = parseBulkLine(line);
				if (!parsed) {
					failures.push({ line, reason: "expected CODE NUMBER [xQTY] [variant]" });
					continue;
				}
				try {
					const res = await this.resolve(parsed, parsed.lang ?? lang, location);
					if ("reason" in res) failures.push({ line, reason: res.reason });
					else resolved.push({ line, item: res });
				} catch (err) {
					console.error("[pokemon-collection] bulk line failed", line, err);
					failures.push({ line, reason: "network error" });
				}
			}
			const written = new Set(await this.onResolved(resolved.map((r) => r.item)));
			for (const { line, item } of resolved) {
				if (written.has(item)) added.push(item);
				else failures.push({ line, reason: "could not add to the note" });
			}
		} finally {
			this.busy = false;
			this.addButton?.setDisabled(false);
		}

		this.report(status, added, failures);
		// Leave only the failed lines in the box, ready to fix and retry.
		this.text = failures.map((f) => f.line).join("\n");
		this.textarea.value = this.text;
	}

	private report(status: HTMLElement, items: BulkItem[], failures: Failure[]): void {
		status.empty();
		const cards = items.reduce((n, it) => n + it.qty, 0);
		status.createDiv({
			text: `Added ${cards} card(s) from ${items.length} line(s).`,
		});
		const warned = items.filter((it) => it.warning);
		if (warned.length) {
			const wl = status.createEl("ul");
			for (const it of warned) wl.createEl("li", { text: `⚠ ${it.warning}` });
		}
		if (!failures.length) return;
		status.createDiv({
			text: `${failures.length} line(s) not added (left in the box above):`,
			cls: "pokemon-collection-error",
		});
		const ul = status.createEl("ul");
		for (const f of failures) ul.createEl("li", { text: `${f.line} — ${f.reason}` });
	}

	/** Resolve a line with the same code + number lookup as the search (P1). */
	private async resolve(
		p: BulkLine,
		lang: string,
		location: string
	): Promise<BulkItem | { reason: string }> {
		const res = await this.plugin.api.findCardByCodeNumber(
			p.code,
			p.num,
			lang,
			true
		);
		if (!res.setId) {
			const hint = await unknownSetHint(this.plugin, p, lang);
			return { reason: `unknown set code "${p.code.toUpperCase()}" in ${lang.toUpperCase()}${hint}` };
		}
		if (!res.brief) {
			return { reason: `no card #${p.num} in ${res.setName ?? res.setId}` };
		}
		const card = await this.plugin.api.getCard(res.brief.id, lang);
		if (!card) return { reason: "could not load card details" };

		const variant = resolveVariant(card, p.variant ?? "");
		const known = variantOptions(card).some((o) => o.value === variant);
		const warnings = res.cards.slice(1).map((other) => {
			const setId = this.plugin.api.setIdFromCardId(other.id);
			return `${p.code.toUpperCase()} ${p.num} is ${card.name}, but also ${other.name}: use "${setId} ${p.num}${p.lang ? ` ${p.lang.toUpperCase()}` : ""}" for that one`;
		});
		if (p.variant && !known && baseType(p.variant)) {
			warnings.push(`variant "${p.variant}" not listed for ${card.name} — added as custom`);
		}
		const qty = p.qty && p.qty > 0 ? p.qty : this.plugin.settings.defaultQuantity;
		// Raw: market × condition multiplier; graded: no automatic price.
		const price = this.plugin.price.rowPrice(
			this.plugin.price.priceFor(card, variant),
			p.condition,
			p.grade
		);
		const entry = await buildEntryFromCard(
			this.plugin,
			card,
			variant,
			lang,
			qty,
			price,
			undefined,
			{ condition: p.condition, grade: p.grade, location }
		);
		return { entry, qty, warning: warnings.join("; ") || undefined };
	}
}
