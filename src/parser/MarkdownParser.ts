import type PokemonCollectionPlugin from "../main";
import type { CardKey, CollectionEntry, Variant } from "../types";
import { cardmarketUrl } from "../cardmarket";
import { currencyFromText, formatMoney, parseMoney } from "../currency";
import { cleanLocation, compareLocations, mergeLocations } from "../location";
import { rowIdentity } from "../rows";
import { englishVariant } from "../variantNames";
import {
	conditionRank,
	DEFAULT_CONDITION,
	gradeScore,
	normalizeCondition,
	normalizeGrade,
	parseCondition,
} from "../condition";

/** Fields a collection table can be sorted by. */
export type SortField =
	| "name"
	| "setName"
	| "number"
	| "variant"
	| "language"
	| "condition"
	| "grade"
	| "quantity"
	| "price"
	| "location";

export type SortDirection = "asc" | "desc";

/** Human labels for the sortable fields. */
export const SORT_FIELD_LABELS: Record<SortField, string> = {
	name: "Card name",
	setName: "Set",
	number: "Number",
	variant: "Variant",
	language: "Language",
	condition: "Condition",
	grade: "Grade",
	quantity: "Quantity",
	price: "Price",
	location: "Location",
};

export const START_MARKER = "<!-- pokemon-collection:start -->";
export const END_MARKER = "<!-- pokemon-collection:end -->";

/**
 * A visible column. The row key (`id:variant:cond[:grade]`) is NOT a column:
 * it is carried in an invisible HTML comment inside the Card cell
 * (`<!--k:id:variant:cond-->`). Parsing is header-driven, so tables with or
 * without the optional columns (and legacy tables that still have an ID
 * column) all round-trip.
 */
interface Column {
	header: string;
	cell: (e: CollectionEntry) => string;
}

/** Max width (px) for in-table thumbnails, so rows stay compact. */
const MAX_TABLE_IMG_WIDTH = 80;

/** Maps a (lowercased) header label to the entry field it feeds. */
type ColField =
	| "name"
	| "setName"
	| "number"
	| "variant"
	| "language"
	| "condition"
	| "grade"
	| "quantity"
	| "price"
	| "location"
	| "id"
	| "image";

const HEADER_FIELD: Record<string, ColField> = {
	image: "image",
	card: "name",
	set: "setName",
	number: "number",
	variant: "variant",
	lang: "language",
	cond: "condition",
	condition: "condition",
	grade: "grade",
	qty: "quantity",
	price: "price",
	location: "location",
	id: "id",
};

/** Matches the hidden key comment inside a Card cell. */
const KEY_COMMENT = /<!--\s*k:(.+?)\s*-->/;

/** Region of a note occupied by a collection section (character offsets). */
export interface SectionRegion {
	/** Offset of the START marker. */
	start: number;
	/** Offset just past the END marker. */
	end: number;
	/** Raw text between (and excluding) the markers. */
	inner: string;
}

/**
 * Reads and writes the Markdown collection table. The table is the source of
 * truth; this module never mutates anything outside the marked section.
 */
export class MarkdownParser {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	// --- key + value formatting --------------------------------------------

	/** Row key `id:variant:cond[:grade]` (condition defaults to NM). */
	keyOf(id: string, variant: Variant, condition?: string, grade?: string): CardKey {
		const cond = normalizeCondition(condition);
		const g = normalizeGrade(grade);
		return g ? `${id}:${variant}:${cond}:${g}` : `${id}:${variant}:${cond}`;
	}

	/** Printing key `id:variant` (meta cache + price history are keyed by it). */
	printingKey(key: CardKey | { id: string; variant: Variant }): CardKey {
		if (typeof key !== "string") return `${key.id}:${key.variant}`;
		const { id, variant } = this.splitKey(key);
		return `${id}:${variant}`;
	}

	/**
	 * Split a key. The id ends at the first colon; the condition is the last
	 * part, or the one before the grade. Legacy `id:variant` keys have
	 * neither and read as NM.
	 */
	splitKey(key: CardKey): { id: string; variant: string; condition: string; grade: string } {
		const parts = key.split(":");
		const id = parts.shift() ?? "";
		const isCond = (s: string | undefined): boolean =>
			!!s && s === s.toUpperCase() && parseCondition(s) === s;
		let condition: string = DEFAULT_CONDITION;
		let grade = "";
		if (parts.length >= 2 && isCond(parts[parts.length - 1])) {
			condition = parts.pop() as string;
		} else if (parts.length >= 3 && isCond(parts[parts.length - 2])) {
			grade = parts.pop() as string;
			condition = parts.pop() as string;
		}
		return { id, variant: englishVariant(parts.join(":")) || "normal", condition, grade };
	}

	/** "€12.00" / "$12.00": the row's currency, else the price source's. */
	formatPrice(price: number | undefined, currency?: string): string {
		if (price === undefined || !Number.isFinite(price)) return "";
		return formatMoney(price, currency ?? this.plugin.price.currency);
	}

	/** "€12.50", "12,50 €", "$1,234.56" → number; blank → undefined. */
	parsePrice(text: string): number | undefined {
		return parseMoney(text);
	}

	// --- section discovery --------------------------------------------------

	findSection(content: string): SectionRegion | null {
		const start = content.indexOf(START_MARKER);
		if (start < 0) return null;
		const endMarker = content.indexOf(END_MARKER, start + START_MARKER.length);
		if (endMarker < 0) return null;
		const end = endMarker + END_MARKER.length;
		const inner = content.slice(start + START_MARKER.length, endMarker);
		return { start, end, inner };
	}

	hasSection(content: string): boolean {
		return this.findSection(content) !== null;
	}

	// --- parsing ------------------------------------------------------------

	/** Parse all entries from a note's collection section (empty if none). */
	parseEntries(content: string): CollectionEntry[] {
		const section = this.findSection(content);
		if (!section) return [];
		return this.parseRows(section.inner);
	}

	private parseRows(block: string): CollectionEntry[] {
		const table = this.readTable(block);
		if (!table) return [];
		return table.rows.flatMap((cells) => this.rowToEntry(cells, table.colMap) ?? []);
	}

	/** A table's rows and, from its header, the field each column holds. Null without a Card column. */
	private readTable(block: string): { colMap: (ColField | null)[]; rows: string[][] } | null {
		const lines = block
			.split(/\r?\n/)
			.map((l) => l.trim())
			.filter((l) => l.startsWith("|"))
			.map((l) => this.splitRow(l));
		const header = lines.findIndex((cells) => this.isHeader(cells));
		if (header < 0) return null;
		return {
			colMap: lines[header].map((c) => HEADER_FIELD[c.toLowerCase()] ?? null),
			// Without the separator row that follows the header.
			rows: lines
				.slice(header + 1)
				.filter((cells) => !cells.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s/g, "")))),
		};
	}

	private isHeader(cells: string[]): boolean {
		return cells.some((c) => c.toLowerCase() === "card");
	}

	/** Build an entry from split cells using the header-derived column map. */
	private rowToEntry(
		cells: string[],
		colMap: (ColField | null)[]
	): CollectionEntry | null {
		const get = (field: ColField): string => {
			const idx = colMap.indexOf(field);
			return idx >= 0 ? (cells[idx] ?? "") : "";
		};

		const rawName = get("name");
		const name = this.stripLink(rawName);

		// Identity: hidden key comment in the Card cell, else a legacy ID column,
		// else fall back to the cache by natural key, else a natural key.
		const variantCol = englishVariant(get("variant").trim()) || "normal";
		let id = "";
		let variant = variantCol;
		let keyCond: string | undefined;
		let keyGrade = "";

		const commentKey = rawName.match(KEY_COMMENT)?.[1]?.trim();
		const legacyId = get("id").trim();
		const rawKey = commentKey || (legacyId.includes(":") ? legacyId : "");
		if (rawKey) {
			const parsed = this.splitKey(rawKey);
			keyCond = parsed.condition;
			keyGrade = parsed.grade;
			if (rawKey.includes("|")) {
				// No TCGdex id. Versions before 1.2.0 left colons in the names, so the key can't be split.
				id = this.naturalId(name, get("setName"));
			} else {
				id = parsed.id;
				variant = parsed.variant;
			}
		} else {
			id = this.resolveIdByNaturalKey(name, get("setName").trim(), variant);
		}

		if (!name && !id) return null;
		// Visible Cond / Grade cells win (they may have been edited by hand);
		// tables without those columns use the key; legacy keys mean NM.
		const condition = colMap.includes("condition")
			? parseCondition(get("condition")) ?? normalizeCondition(keyCond)
			: normalizeCondition(keyCond);
		const grade = colMap.includes("grade")
			? normalizeGrade(get("grade"))
			: normalizeGrade(keyGrade);
		const key = id
			? this.keyOf(id, variant, condition, grade)
			: this.naturalKey(name, get("setName").trim(), variant, condition, grade);

		const quantity = Math.max(
			0,
			Number.parseInt(get("quantity").replace(/[^0-9]/g, "") || "0", 10) || 0
		);

		return {
			id,
			name: name.trim(),
			setName: get("setName").trim(),
			number: get("number").trim(),
			variant,
			language: get("language").trim() || this.defaultLang(),
			condition,
			grade: grade || undefined,
			quantity,
			price: this.parsePrice(get("price")),
			currency: this.parsePrice(get("price")) !== undefined ? currencyFromText(get("price")) : undefined,
			location: cleanLocation(get("location")),
			key,
		};
	}

	/**
	 * Extract the identity key from a single table line (used by "update
	 * selected card" for the row under the cursor). Returns null if none.
	 */
	keyFromRow(line: string): string | null {
		const trimmed = line.trim();
		if (!trimmed.startsWith("|")) return null;
		const comment = trimmed.match(KEY_COMMENT);
		if (comment) return comment[1].trim();
		// Legacy: an id:variant cell.
		const cell = this.splitRow(trimmed).find((c) =>
			/^[A-Za-z0-9-]+:.+$/.test(c)
		);
		return cell ?? null;
	}

	/** Look up a card id in the meta cache by its visible natural fields. */
	private resolveIdByNaturalKey(
		name: string,
		setName: string,
		variant: string
	): string {
		const nName = name.trim().toLowerCase();
		const nSet = setName.trim().toLowerCase();
		for (const meta of Object.values(this.plugin.cache.getAllMeta())) {
			const texts = [meta, ...Object.values(meta.local ?? {})];
			if (texts.some((t) => t.name?.toLowerCase() === nName && t.setName?.toLowerCase() === nSet)) {
				return meta.id;
			}
		}
		return "";
	}

	/**
	 * Stands in for the id in the key of a row whose TCGdex id could not be
	 * recovered. Without colons, since the id part of a key ends at the first one.
	 */
	private naturalId(name: string, setName: string): string {
		return `${setName}|${name}`.replace(/:/g, "").trim();
	}

	/** A stable key for rows whose TCGdex id could not be recovered. */
	private naturalKey(
		name: string,
		setName: string,
		variant: string,
		condition: string,
		grade: string
	): string {
		return this.keyOf(this.naturalId(name, setName), variant, condition, grade);
	}

	/** Position in {@link parseEntries} of the card on line number `line` of `content`; -1 if there is none. */
	entryIndexAt(content: string, line: number): number {
		const section = this.findSection(content);
		if (!section) return -1;
		const first = content.slice(0, section.start + START_MARKER.length).split("\n").length - 1;
		const rows = section.inner.split("\n");
		const countTo = (end: number): number => this.parseRows(rows.slice(0, Math.max(0, end)).join("\n")).length;
		const before = countTo(line - first);
		return countTo(line - first + 1) > before ? before : -1;
	}

	/**
	 * Split a Markdown table row into trimmed cell values. Handles `\|`, and the
	 * unescaped pipes that versions before 1.2.0 wrote inside a key comment.
	 */
	private splitRow(row: string): string[] {
		// Split on unescaped pipes. (No regex lookbehind: it crashes on iOS < 16.4.)
		const parts: string[] = [];
		let cell = "";
		for (let i = 0; i < row.length; i++) {
			const c = row[i];
			if (c === "\\" && row[i + 1] === "|") {
				cell += "\\|";
				i++;
			} else if (c === "|" && /<!--\s*k:(?!.*-->)/.test(cell) && row.includes("-->", i)) {
				cell += c;
			} else if (c === "|") {
				parts.push(cell);
				cell = "";
			} else {
				cell += c;
			}
		}
		parts.push(cell);
		// Drop the empty leading/trailing cells produced by the outer pipes.
		if (parts.length && parts[0].trim() === "") parts.shift();
		if (parts.length && parts[parts.length - 1].trim() === "") parts.pop();
		return parts.map((c) => c.replace(/\\\|/g, "|").trim());
	}

	// --- rendering ----------------------------------------------------------

	private escape(value: string): string {
		return value.replace(/\|/g, "\\|");
	}

	/** Extract the display text from a Card cell (strips the key comment + link). */
	private stripLink(value: string): string {
		const noComment = value.replace(KEY_COMMENT, "").trim();
		const m = noComment.match(/^\[(.+?)\]\((?:.*?)\)$/);
		return m ? m[1] : noComment;
	}

	/**
	 * Render the Card cell: a Cardmarket link plus a hidden key comment
	 * (`<!--k:id:variant:cond-->`) that replaces the old visible ID column.
	 */
	private nameCell(e: CollectionEntry): string {
		const name = this.escape(e.name);
		const url =
			this.plugin.cache.getMeta(this.printingKey(e))?.cardmarketUrl ??
			cardmarketUrl(e.setName, e.name);
		const link = e.name && url ? `[${name}](${url})` : name;
		return `${link}<!--k:${this.escape(e.key)}-->`;
	}

	/** The columns of a table for `entries`: "Image" depends on the setting, "Location" also on the rows. */
	private columns(entries: CollectionEntry[]): Column[] {
		const { imageColumn, locationColumn } = this.plugin.settings;
		const columns: Column[] = [
			{ header: "Card", cell: (e) => this.nameCell(e) },
			{ header: "Set", cell: (e) => this.escape(e.setName) },
			{ header: "Number", cell: (e) => this.escape(e.number) },
			{ header: "Variant", cell: (e) => this.escape(String(e.variant)) },
			{ header: "Cond", cell: (e) => this.escape(e.condition || DEFAULT_CONDITION) },
			{ header: "Grade", cell: (e) => this.escape(e.grade ?? "") },
			{ header: "Lang", cell: (e) => this.escape(e.language) },
			{ header: "Qty", cell: (e) => String(e.quantity) },
			{ header: "Price", cell: (e) => this.formatPrice(e.price, e.currency) },
		];
		if (imageColumn) columns.unshift({ header: "Image", cell: (e) => this.imageCell(e) });
		// Turning the setting off must not delete locations.
		if (locationColumn || entries.some((e) => e.location)) {
			columns.push({ header: "Location", cell: (e) => this.escape(cleanLocation(e.location) ?? "") });
		}
		return columns;
	}

	/**
	 * A sized, table-safe thumbnail. We use an HTML <img> with an explicit
	 * width: it renders reliably in Obsidian tables (unlike the escaped-pipe
	 * Markdown width syntax) and contains no pipe, so it never splits the cell
	 * or our own row parser.
	 */
	private imageCell(e: CollectionEntry): string {
		const base = this.plugin.cache.getImage(this.printingKey(e), e.language);
		const url = this.plugin.api.imageUrl(base, "low");
		if (!url) return "";
		const width = Math.min(this.plugin.settings.imageSize, MAX_TABLE_IMG_WIDTH);
		const alt = e.name.replace(/["|]/g, " ");
		return `<img src="${url}" width="${width}" alt="${alt}">`;
	}

	/** Full section text (markers + table) for the given entries. */
	renderSection(entries: CollectionEntry[]): string {
		const columns = this.columns(entries);
		const line = (cells: string[]): string => `| ${cells.join(" | ")} |`;
		const table = [
			line(columns.map((c) => c.header)),
			line(columns.map(() => "---")),
			...entries.map((e) => line(columns.map((c) => c.cell(e)))),
		].join("\n");
		return `${START_MARKER}\n${table}\n${END_MARKER}`;
	}

	// --- mutation helpers ---------------------------------------------------

	/** Return a new array of entries sorted by `field` in `dir` order; rows without a location always come last. */
	sortEntries(
		entries: CollectionEntry[],
		field: SortField,
		dir: SortDirection
	): CollectionEntry[] {
		const factor = dir === "desc" ? -1 : 1;
		const sorted = entries.slice().sort((a, b) => {
			if (field === "location" && !a.location !== !b.location) return a.location ? -1 : 1;
			let r: number;
			switch (field) {
				case "quantity":
					r = a.quantity - b.quantity;
					break;
				case "price":
					r = (a.price ?? 0) - (b.price ?? 0);
					break;
				case "condition":
					r = conditionRank(a.condition) - conditionRank(b.condition);
					break;
				case "grade":
					r = gradeScore(a.grade) - gradeScore(b.grade);
					break;
				case "number":
					// Numeric-aware compare so "9" < "10" and "SV107" sorts sanely.
					r = a.number.localeCompare(b.number, undefined, {
						numeric: true,
						sensitivity: "base",
					});
					break;
				case "location":
					r = compareLocations(a.location ?? "", b.location ?? "");
					break;
				default:
					r = String(a[field] ?? "").localeCompare(String(b[field] ?? ""), undefined, {
						sensitivity: "base",
					});
			}
			return r * factor;
		});
		return sorted;
	}

	/** Entries in the configured auto-sort order; unchanged when it is off. */
	autoSort(entries: CollectionEntry[]): CollectionEntry[] {
		const s = this.plugin.settings;
		return s.autoSort
			? this.sortEntries(entries, s.autoSortField, s.autoSortDirection)
			: entries;
	}

	/**
	 * Merge `entry` into the list: if the same row (by {@link rowIdentity} or
	 * `isSame`) exists, add `addQty` to its quantity (and refresh its price if
	 * provided, and add its location); otherwise append. Returns a new array.
	 */
	upsert(
		entries: CollectionEntry[],
		entry: CollectionEntry,
		addQty: number,
		isSame: (e: CollectionEntry) => boolean = (e) =>
			rowIdentity(e) === rowIdentity(entry)
	): CollectionEntry[] {
		const next = entries.slice();
		// A card can have several rows; the one in the same place is the best match.
		let idx = next.findIndex((e) => isSame(e) && e.location === entry.location);
		if (idx < 0) idx = next.findIndex(isSame);
		if (idx >= 0) {
			const existing = next[idx];
			next[idx] = {
				...existing,
				quantity: existing.quantity + addQty,
				price: entry.price ?? existing.price,
				currency: entry.price !== undefined ? entry.currency : existing.currency,
				location: mergeLocations(existing.location, entry.location),
			};
		} else {
			next.push({ ...entry, quantity: addQty });
		}
		return next;
	}

	/**
	 * Replace the collection section in `content` with a table for `entries`.
	 * Requires an existing section; returns null if none is present so the
	 * caller can decide where to insert a fresh one. Throws if the cards in the
	 * existing table can't be read, since they would be lost.
	 */
	replaceSection(
		content: string,
		entries: CollectionEntry[]
	): string | null {
		const section = this.findSection(content);
		if (!section) return null;
		this.requireReadable(content);
		const rendered = this.renderSection(entries);
		return content.slice(0, section.start) + rendered + content.slice(section.end);
	}

	/** Throws, with the reason, if `content` has a table its cards can't be read from. */
	requireReadable(content: string): void {
		const block = this.findSection(content)?.inner ?? "";
		if (/^\s*\|/m.test(block) && !this.readTable(block)?.colMap.includes("quantity")) {
			throw new Error('the card table needs columns named "Card" and "Qty"');
		}
	}

	/** Like {@link replaceSection}, but a note without a section gets one at its end. */
	putEntries(content: string, entries: CollectionEntry[]): string {
		const replaced = this.replaceSection(content, entries);
		if (replaced !== null) return replaced;
		const sep = content.length === 0 ? "" : content.endsWith("\n") ? "\n" : "\n\n";
		return `${content}${sep}${this.renderSection(entries)}\n`;
	}

	private defaultLang(): string {
		return (this.plugin.settings.preferredLanguage || "en").toUpperCase();
	}
}
