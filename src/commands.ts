import { Editor, Notice, TFile } from "obsidian";
import type PokemonCollectionPlugin from "./main";
import type { CardAdd, CardKey, CollectionEntry } from "./types";
import { CardSearchModal, CardWriter } from "./ui/CardSearchModal";
import { SortModal } from "./ui/SortModal";
import { AddByLinkModal } from "./ui/AddByLinkModal";
import { ManualAddModal } from "./ui/ManualAddModal";
import { BulkAddModal } from "./ui/BulkAddModal";
import { SetChoice, SetCompletionModal } from "./ui/SetCompletionModal";
import { CreateListNoteModal, NotePickerModal } from "./ui/ListModals";
import { cards } from "./ui/deckControls";
import { TradeCandidatesModal } from "./ui/TradeCandidatesModal";
import type { NoteEntries } from "./services/CollectionService";
import { TradeCandidate, tradeRows } from "./trade";
import { createListNote, withListNote } from "./ui/listNotes";
import { CsvImportModal, ExportScopeModal, ImportOutcome, ImportPlan } from "./ui/CsvModals";
import { EXPORT_COLUMNS, readTable } from "./services/CsvImportService";
import { toCsv } from "./csv";
import { formatMoney } from "./currency";
import { cardNotePath, layoutTemplate } from "./cardLayout";
import { ensureFolder, safeNoteName } from "./notes";
import { rowIdentity, withoutRows } from "./rows";
import { InsertOptions, setEditorValue } from "./services/NoteWriter";
import { addedMessage } from "./ui/addedMessage";
import { errorText } from "./errors";
import { CardSearchQuery, isTcgdexId } from "./services/ApiService";
import { OrganizeModal } from "./ui/OrganizeModal";
import { SetLocationModal } from "./ui/SetLocationModal";
import { CreateDeckModal } from "./ui/CreateDeckModal";
import { openDecks } from "./ui/DecksView";

/** Queue a card for the note at `path`. */
function addToNote(byNote: Map<string, CardAdd[]>, path: string, card: CardAdd): void {
	const cards = byNote.get(path);
	if (cards) cards.push(card);
	else byNote.set(path, [card]);
}

/** Adds cards to notes; resolves to the ones that were written. */
type CardAdder = (cards: CardAdd[]) => Promise<CardAdd[]>;

/** Adds one card at a time, for the search window. */
function oneCard(add: CardAdder): CardWriter {
	return async (entry, qty) => (await add([{ entry, qty }])).length > 0;
}

/** Registers all plugin commands and holds their implementations. */
export class CommandController {
	private plugin: PokemonCollectionPlugin;
	/** The running "update all prices", so a second click doesn't start another. */
	private priceUpdate: Promise<void> | null = null;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	register(): void {
		const plugin = this.plugin;

		plugin.addCommand({
			id: "add-card",
			name: "Add card",
			callback: () => this.addCard(),
		});

		plugin.addCommand({
			id: "add-card-from-link",
			name: "Add card from Cardmarket link",
			callback: () => this.addCardFromLink(),
		});

		plugin.addCommand({
			id: "add-card-manually",
			name: "Add card manually",
			callback: () => this.addCardManually(),
		});

		plugin.addCommand({
			id: "bulk-add",
			name: "Bulk add cards from list",
			callback: () => this.bulkAdd(),
		});

		plugin.addCommand({
			id: "update-selected-card",
			name: "Update selected card price",
			editorCallback: (editor, ctx) => {
				if (ctx.file) void this.updateSelectedCard(editor, ctx.file);
			},
		});

		plugin.addCommand({
			id: "update-note-prices",
			name: "Update current note prices",
			editorCallback: (_editor, ctx) => {
				if (ctx.file) void this.updateFilePrices(ctx.file);
			},
		});

		plugin.addCommand({
			id: "update-all-prices",
			name: "Update all collection prices",
			callback: () => this.updateAllPrices(),
		});

		plugin.addCommand({
			id: "create-dashboard-note",
			name: "Create dashboard note",
			callback: () => this.createDashboardNote(),
		});

		plugin.addCommand({
			id: "show-set-completion",
			name: "Show set completion",
			callback: () =>
				new SetCompletionModal(plugin, (c) => void this.createSetNote(c)).open(),
		});

		plugin.addCommand({
			id: "move-card-to-collection",
			name: "Move card to collection",
			editorCallback: (editor, ctx) => {
				if (ctx.file) void this.moveToCollection(editor, ctx.file);
			},
		});

		plugin.addCommand({
			id: "find-trade-candidates",
			name: "Find trade candidates",
			callback: () => void this.findTradeCandidates(),
		});

		plugin.addCommand({
			id: "create-list-note",
			name: "Create wishlist / trade note",
			callback: () =>
				new CreateListNoteModal(plugin.app, (type, name) => {
					void createListNote(plugin, type, name).then((file) => {
						if (file) void plugin.app.workspace.getLeaf(true).openFile(file);
					});
				}).open(),
		});

		plugin.addCommand({
			id: "create-deck",
			name: "Create deck",
			callback: () =>
				new CreateDeckModal(plugin, (file) => void plugin.app.workspace.getLeaf(true).openFile(file)).open(),
		});

		plugin.addCommand({
			id: "open-decks",
			name: "Open decks",
			callback: () => void openDecks(plugin.app),
		});

		plugin.addCommand({
			id: "export-csv",
			name: "Export collection to CSV",
			callback: () => this.exportCsvCommand(),
		});

		plugin.addCommand({
			id: "import-csv",
			name: "Import cards from CSV",
			callback: () => this.importCsvCommand(),
		});

		plugin.addCommand({
			id: "sort-collection-table",
			name: "Sort collection table",
			editorCallback: (editor) => this.sortTable(editor),
		});

		plugin.addCommand({
			id: "set-location",
			name: "Set location",
			editorCallback: (editor, ctx) => {
				if (ctx.file) this.setLocation(editor, ctx.file);
			},
		});

		plugin.addCommand({
			id: "organize-collection",
			name: "Organize collection",
			callback: () => new OrganizeModal(plugin).open(),
		});

		plugin.addCommand({
			id: "refresh-sets",
			name: "Refresh Pokémon sets",
			callback: () =>
				void this.plugin.setIndex.refreshSets(
					this.plugin.settings.preferredLanguage
				),
		});

		plugin.addCommand({
			id: "rebuild-set-index",
			name: "Rebuild Pokémon set index",
			callback: () =>
				void this.plugin.setIndex.rebuild([
					this.plugin.settings.preferredLanguage,
					"en",
				]),
		});
	}

	// --- Sort ---------------------------------------------------------------

	private sortTable(editor: Editor): void {
		const md = this.plugin.markdown;
		const content = editor.getValue();
		if (!md.hasSection(content)) {
			new Notice("This note has no Pokémon collection table.");
			return;
		}

		new SortModal(this.plugin, (field, dir) => {
			const current = editor.getValue();
			const entries = md.parseEntries(current);
			const sorted = md.sortEntries(entries, field, dir);
			try {
				const newContent = md.replaceSection(current, sorted);
				if (newContent) setEditorValue(editor, newContent);
				new Notice(`Sorted by ${field} (${dir}).`);
			} catch (err) {
				console.error("[pokemon-collection] sort failed", err);
				new Notice(`Could not sort the table: ${errorText(err)}`);
			}
		}).open();
	}

	// --- Location -----------------------------------------------------------

	private setLocation(editor: Editor, file: TFile): void {
		const { markdown: md } = this.plugin;
		const content = editor.getValue();
		if (!this.canRead(file, content)) return;
		const entries = md.parseEntries(content);
		if (!entries.length) {
			new Notice("This note has no cards.");
			return;
		}
		new SetLocationModal(this.plugin, file, entries, md.entryIndexAt(content, editor.getCursor().line)).open();
	}

	// --- Dashboard note -----------------------------------------------------

	/** Create (or open) a note containing a live `pokemon-dashboard` block. */
	private async createDashboardNote(): Promise<void> {
		const vault = this.plugin.app.vault;
		const folder = this.plugin.settings.collectionFolder.trim();
		const path = `${folder ? `${folder}/` : ""}Pokémon Dashboard.md`;

		let file = vault.getAbstractFileByPath(path);
		if (!(file instanceof TFile)) {
			await ensureFolder(vault, folder);
			const content =
				"# Pokémon Collection Dashboard\n\n```pokemon-dashboard\n```\n";
			file = await vault.create(path, content);
		}

		if (file instanceof TFile) {
			await this.plugin.app.workspace.getLeaf(true).openFile(file);
		}
	}

	/** Create (or open) a note with a ```pokemon-set block for a set. */
	private async createSetNote(choice: SetChoice): Promise<void> {
		const vault = this.plugin.app.vault;
		const root = this.plugin.settings.collectionFolder.trim();
		const folder = `${root ? `${root}/` : ""}Sets`;
		const preferred = this.plugin.settings.preferredLanguage || "en";
		const tag = [choice.code ?? choice.setId];
		if (choice.lang !== preferred) tag.push(choice.lang.toUpperCase());
		const safe = safeNoteName(`${choice.name} (${tag.join(", ")})`);
		const path = `${folder}/${safe}.md`;

		let file = vault.getAbstractFileByPath(path);
		if (!(file instanceof TFile)) {
			await ensureFolder(vault, folder);
			const lines = [choice.code ?? choice.setId];
			if (choice.lang !== preferred) lines.push(`lang: ${choice.lang}`);
			const title = choice.code ? `${choice.name} (${choice.code})` : choice.name;
			const fence = "```";
			const content = `# ${title}\n\n${fence}pokemon-set\n${lines.join("\n")}\n${fence}\n`;
			file = await vault.create(path, content);
		}
		if (file instanceof TFile) {
			await this.plugin.app.workspace.getLeaf(true).openFile(file);
		}
	}

	// --- Wishlist / trade lists ----------------------------------------------

	/** Move the wishlist row under the cursor into a picked collection note. */
	private async moveToCollection(editor: Editor, file: TFile): Promise<void> {
		const { markdown: md, collection, writer } = this.plugin;
		if (collection.listTypeOf(file) !== "wishlist") {
			new Notice('Use this in a wishlist note (frontmatter "pokemon-list: wishlist").');
			return;
		}
		if (!this.canRead(file, editor.getValue())) return;
		const entry = this.cardAtCursor(editor);
		if (!entry?.key) {
			new Notice("Place the cursor on a card row in the wishlist table.");
			return;
		}

		const targets = (await collection.scanNotes(["collection"]))
			.map((n) => n.file)
			.filter((f) => f.path !== file.path);
		if (!targets.length) {
			new Notice("No collection notes with a card table found in the collection folder.");
			return;
		}

		new NotePickerModal(
			this.plugin.app,
			targets,
			`Move ${entry.name} (${entry.variant}) to which collection note?`,
			(target) =>
				void writer.enqueue(async () => {
					const qty = Math.max(1, entry.quantity);
					try {
						// Add first (merges into the same row if there is one), then
						// remove from the wishlist.
						await writer.modify(target, (c) => writer.withEntry(c, entry, qty));
						await writer.modify(file, (c) => {
							const rest = withoutRows(md.parseEntries(c), [entry]);
							return md.replaceSection(c, rest) ?? c;
						});
						new Notice(`Moved ${entry.name} (${entry.variant}) ×${qty} to ${target.basename}.`);
					} catch (err) {
						console.error("[pokemon-collection] move failed", err);
						new Notice(`Could not move the card to ${target.basename}: ${errorText(err)}`);
					}
				})
		).open();
	}

	/** Show collection cards with Qty > 1 and offer to write the copies no deck needs to a trade note. */
	private async findTradeCandidates(): Promise<void> {
		const { collection, deckLibrary } = this.plugin;
		try {
			if (!(await collection.tradeCandidates()).length) {
				new Notice("No duplicates: every collection card has Qty 1.");
				return;
			}
			const hasDecks = (await deckLibrary.decks()).length > 0;
			new TradeCandidatesModal(this.plugin, hasDecks, (candidates) =>
				void withListNote(this.plugin, "trade", "Add spare copies to which trade note?", (file) =>
					this.writeTradeNote(file, candidates)
				)
			).open();
		} catch (err) {
			console.error("[pokemon-collection] failed to find trade candidates", err);
			new Notice(`Could not find trade candidates: ${errorText(err)}`, 10000);
		}
	}

	/** Upsert candidates into a trade note with Qty = spare copies, and take off those without any (idempotent). */
	private writeTradeNote(file: TFile, candidates: TradeCandidate[]): Promise<void> {
		const { markdown: md, writer } = this.plugin;
		const spare = candidates.filter((c) => c.surplus);
		const needed = new Set(candidates.filter((c) => !c.surplus).map((c) => rowIdentity(c.entry)));
		let removed = 0;
		return writer.enqueue(async () => {
			try {
				await writer.modify(file, (content) => {
					const before = md.parseEntries(content);
					const kept = before.filter((e) => !needed.has(rowIdentity(e)));
					removed = before.length - kept.length;
					return md.putEntries(content, md.autoSort(tradeRows(kept, spare)));
				});
			} catch (err) {
				console.error("[pokemon-collection] failed to write the trade note", err);
				new Notice(`Could not write to ${file.basename}: ${errorText(err)}`, 10000);
				return;
			}
			new Notice(
				[
					spare.length ? `Wrote ${cards(spare.length)} to ${file.basename}.` : "",
					removed ? `Took ${cards(removed)} that your decks need off ${file.basename}.` : "",
				]
					.filter(Boolean)
					.join(" ") || `Nothing to change in ${file.basename}.`
			);
			await this.plugin.app.workspace.getLeaf(false).openFile(file);
		});
	}

	// --- CSV export / import -------------------------------------------------

	private exportCsvCommand(): void {
		const active = this.plugin.app.workspace.getActiveFile();
		const run = (scope: "all" | TFile): void => void this.exportCsv(scope);
		if (active && active.extension === "md") {
			void this.plugin.app.vault.cachedRead(active).then((c) => {
				if (this.plugin.markdown.hasSection(c)) {
					new ExportScopeModal(this.plugin.app, active, run).open();
				} else run("all");
			});
		} else run("all");
	}

	/** Write every card in scope to `<folder>/Exports/…csv` (our own format). */
	async exportCsv(scope: "all" | TFile): Promise<TFile | null> {
		const md = this.plugin.markdown;
		const notes =
			scope === "all"
				? await this.plugin.collection.scanNotes()
				: [{ file: scope, entries: md.parseEntries(await this.plugin.app.vault.read(scope)) }];
		const rows: string[][] = [[...EXPORT_COLUMNS]];
		for (const { file, entries } of notes) {
			for (const e of entries) {
				rows.push([
					e.id,
					e.name,
					e.setName,
					this.setCodeFor(e.id),
					e.number,
					String(e.variant),
					e.language,
					String(e.quantity),
					e.price !== undefined ? e.price.toFixed(2) : "",
					"", // paid: no Paid column in the table yet
					e.condition,
					e.grade ?? "",
					file.path,
					e.price !== undefined ? e.currency ?? this.plugin.price.currency : "",
					e.location ?? "",
				]);
			}
		}
		if (rows.length === 1) {
			new Notice("No cards to export.");
			return null;
		}

		const vault = this.plugin.app.vault;
		const root = this.plugin.settings.collectionFolder.trim();
		const folder = `${root ? `${root}/` : ""}Exports`;
		await ensureFolder(vault, folder);
		const d = new Date();
		const pad = (n: number): string => String(n).padStart(2, "0");
		const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
		const base = scope === "all" ? "pokemon-collection" : scope.basename;
		const path = `${folder}/${base} ${stamp}.csv`;
		// BOM so Excel reads UTF-8 names (é, ★) correctly.
		const file = await vault.create(path, `\uFEFF${toCsv(rows)}`);
		new Notice(`Exported ${rows.length - 1} card row(s) to ${path}.`, 8000);
		return file;
	}

	/** Short set code for a card id ("sv10-021" → "DRI"), else the set id. */
	private setCodeFor(id: string): string {
		if (!isTcgdexId(id)) return "";
		const setId = this.plugin.api.setIdFromCardId(id);
		const index = this.plugin.setIndex;
		const entry =
			index.allSets("en").find((s) => s.id === setId) ??
			index.allSets().find((s) => s.id === setId);
		return entry?.abbreviation ?? setId;
	}

	private importCsvCommand(): void {
		const app = this.plugin.app;
		const csvs = app.vault.getFiles().filter((f) => f.extension.toLowerCase() === "csv");
		if (!csvs.length) {
			new Notice("No .csv files in the vault. Copy the export file into your vault first.");
			return;
		}
		const active = app.workspace.getActiveFile();
		const target = active && active.extension === "md" ? active : null;
		new NotePickerModal(app, csvs, "Import which CSV file?", (file) => {
			void app.vault.read(file).then((text) => {
				const table = readTable(text);
				if (!table.headers.length || !table.rows.length) {
					new Notice(`${file.name} has no rows.`);
					return;
				}
				new CsvImportModal(this.plugin, file, table, target, (plan) => this.runImport(plan)).open();
			});
		}).open();
	}

	/** Build entries for an import plan and write them, one write per note. */
	private async runImport(plan: ImportPlan): Promise<ImportOutcome> {
		const csv = this.plugin.csvImport;
		const exact = plan.presetId === "ours";
		const byNote = new Map<string, CardAdd[]>();
		const manual = new Set<CardAdd>();
		const add = (note: string, entry: CollectionEntry, isManual: boolean): void => {
			const path =
				plan.original && note ? (note.endsWith(".md") ? note : `${note}.md`) : plan.target.path;
			const card = { entry, qty: entry.quantity };
			if (isManual) manual.add(card);
			addToNote(byNote, path, card);
		};

		for (const r of plan.result.resolved) {
			add(r.fields.note, await csv.entryFor(r, plan.presetId), r.method === "manual-id");
		}
		if (plan.unresolved === "manual") {
			for (const u of plan.result.unresolved) {
				if (!u.fields.name) continue;
				const keepId = exact && u.fields.id ? u.fields.id : undefined;
				add(u.fields.note, await csv.manualEntry(u.fields, plan.presetId, keepId), true);
			}
		}

		const written = await this.plugin.writer.insertByNote(byNote);
		return {
			added: written.cards.length,
			manual: written.cards.filter((c) => manual.has(c)).length,
			notes: written.paths.length,
		};
	}

	// --- Add card -----------------------------------------------------------

	private addCard(): void {
		const add = this.cardAdder();
		if (!add) return;
		new CardSearchModal(this.plugin, oneCard(add)).open();
	}

	private addCardFromLink(): void {
		const add = this.cardAdder();
		if (!add) return;
		new AddByLinkModal(this.plugin, (query: CardSearchQuery) => {
			new CardSearchModal(this.plugin, oneCard(add), query).open();
		}).open();
	}

	private addCardManually(): void {
		const add = this.cardAdder();
		if (!add) return;
		new ManualAddModal(this.plugin, (entry, qty) => void add([{ entry, qty }])).open();
	}

	private bulkAdd(): void {
		const add = this.cardAdder();
		if (add) new BulkAddModal(this.plugin, add).open();
	}

	/**
	 * Adds cards to the open note, or to the notes picked by the "Where new
	 * cards go" layout (an open wishlist or trade list still gets them all).
	 * Null, after a notice, if a note has to be open and none is.
	 */
	private cardAdder(): CardAdder | null {
		const { app, cache, collection, markdown, settings } = this.plugin;
		const active = app.workspace.getActiveFile();
		const note = active?.extension === "md" ? active : null;
		const template = layoutTemplate(settings);
		if (note && (template === null || collection.listTypeOf(note) !== "collection")) {
			return (cards) => this.addCards(cards, () => note.path);
		}
		if (template === null) {
			new Notice('Open a note first, or change "Where new cards go" in the settings.');
			return null;
		}
		return (cards) =>
			this.addCards(
				cards,
				(entry) =>
					cardNotePath(settings.collectionFolder, template, {
						setName: entry.setName,
						rarity: cache.getMeta(markdown.printingKey(entry))?.rarity,
					}),
				{ ownedOnly: true }
			);
	}

	/** Add cards to their notes and say where they went. Returns the cards that were written. */
	private async addCards(
		cards: CardAdd[],
		pathFor: (entry: CollectionEntry) => string,
		options?: InsertOptions
	): Promise<CardAdd[]> {
		const byNote = new Map<string, CardAdd[]>();
		for (const card of cards) addToNote(byNote, pathFor(card.entry), card);
		const written = await this.plugin.writer.insertByNote(byNote, options);
		if (written.cards.length) {
			new Notice(
				addedMessage(written.cards, written.paths),
				written.paths.length > 1 ? 8000 : undefined
			);
		}
		return written.cards;
	}

	/** The card on the table row under the cursor. */
	private cardAtCursor(editor: Editor): CollectionEntry | undefined {
		const { markdown: md } = this.plugin;
		const content = editor.getValue();
		return md.parseEntries(content)[md.entryIndexAt(content, editor.getCursor().line)];
	}

	/** Whether the cards of a note can be read; shows why if not. */
	private canRead(file: TFile, content: string): boolean {
		try {
			this.plugin.markdown.requireReadable(content);
			return true;
		} catch (err) {
			new Notice(`Could not read ${file.basename}: ${errorText(err)}`, 10000);
			return false;
		}
	}

	// --- Update selected card ----------------------------------------------

	private async updateSelectedCard(editor: Editor, file: TFile): Promise<void> {
		const md = this.plugin.markdown;
		if (!this.canRead(file, editor.getValue())) return;
		const row = this.cardAtCursor(editor);
		if (!row) {
			new Notice("Place the cursor on a card row in the collection table.");
			return;
		}
		if (row.grade) {
			new Notice(`${row.name} is graded (${row.grade}) — its price is set by hand.`);
			return;
		}

		const notice = new Notice(`Updating ${row.name}…`, 0);
		const market = await this.marketPrices([row]);
		notice.hide();

		const isRow = (e: CollectionEntry): boolean => rowIdentity(e) === rowIdentity(row);
		if (!(await this.plugin.writer.enqueue(() => this.writePrices(file, market, isRow)))) return;

		const price = this.plugin.price.rowPrice(
			market.get(md.printingKey(row)),
			row.condition,
			row.grade
		);
		new Notice(
			price !== undefined
				? `${row.name} (${row.condition}): ${md.formatPrice(price)}`
				: `No price available for ${row.name}.`
		);
	}

	// --- Update current note -----------------------------------------------

	/** Fetch fresh prices for every row of one note. */
	async updateFilePrices(file: TFile): Promise<void> {
		const { markdown, writer } = this.plugin;
		const content = await writer.read(file);
		if (!this.canRead(file, content)) return;
		const entries = markdown.parseEntries(content);
		if (!entries.length) {
			new Notice("This note has no cards to update.");
			return;
		}
		const notice = new Notice(`Updating ${entries.length} cards…`, 0);
		try {
			const market = await this.marketPrices(entries);
			if (!(await writer.enqueue(() => this.writePrices(file, market)))) return;
		} finally {
			notice.hide();
		}
		new Notice("Note prices updated.");
	}

	// --- Update all + snapshot ---------------------------------------------

	/** Fetch fresh prices for every collection note and record a snapshot. */
	updateAllPrices(): Promise<void> {
		if (this.priceUpdate) {
			new Notice("Prices are already being updated…");
			return this.priceUpdate;
		}
		this.priceUpdate = this.runUpdateAllPrices().finally(() => {
			this.priceUpdate = null;
		});
		return this.priceUpdate;
	}

	private async runUpdateAllPrices(): Promise<void> {
		const { collection, markdown: md, writer } = this.plugin;
		const scanned = await collection.scanNotes();
		if (!scanned.length) {
			new Notice("No collection notes found in the configured folder.");
			return;
		}
		const all = scanned.flatMap((n) => n.entries);

		const printings = new Set(all.filter((e) => !e.grade).map((e) => md.printingKey(e)));
		const notice = new Notice(`Updating prices for ${printings.size} cards…`, 0);
		let owned: NoteEntries[] | null;
		try {
			const market = await this.marketPrices(all);
			owned = await writer.enqueue(async () => {
				let complete = true;
				// Cards may have moved between notes while prices loaded, so list the notes again.
				for (const file of await collection.getCollectionFiles()) {
					const written = await this.writePrices(file, market);
					if (!written && collection.listTypeOf(file) === "collection") complete = false;
				}
				// Wishlists and trade lists get new prices too, but only what you own counts towards the value.
				return complete ? collection.scanNotes(["collection"]) : null;
			});
		} finally {
			notice.hide();
		}
		if (!owned) {
			new Notice("The collection value was not recorded, because not every note could be updated.", 10000);
			return;
		}

		let totalValue = 0;
		let totalCards = 0;
		let otherCurrency = 0;
		const cur = this.plugin.price.currency;
		const uniq = new Set<string>();

		for (const { entries } of owned) {
			for (const e of entries) {
				// Never add two currencies: a graded card's manual price in
				// the old currency stays out of the total until re-entered.
				if (e.price !== undefined && (e.currency ?? cur) !== cur) {
					otherCurrency++;
				} else {
					totalValue += e.quantity * (e.price ?? 0);
				}
				totalCards += e.quantity;
				uniq.add(rowIdentity(e));
			}
		}

		await this.plugin.cache.addSnapshot({
			timestamp: new Date().toISOString(),
			totalValue,
			totalCards,
			uniqueCards: uniq.size,
			currency: cur,
		});

		new Notice(
			`Updated ${printings.size} cards. Collection value: ${formatMoney(totalValue, cur)}.` +
				(otherCurrency
					? ` ${otherCurrency} row(s) keep a price in another currency (manual/graded) and are not counted.`
					: ""),
			otherCurrency ? 10000 : 5000
		);
	}

	// --- shared price refresh ----------------------------------------------

	/**
	 * Fetch the market (NM) price once per printing (`id:variant`) of the
	 * raw rows; graded rows have no automatic price, so they need none.
	 */
	private async marketPrices(
		entries: CollectionEntry[]
	): Promise<Map<CardKey, number | undefined>> {
		const md = this.plugin.markdown;
		const map = new Map<CardKey, number | undefined>();
		for (const e of entries) {
			if (e.grade || !e.id) continue;
			const pk = md.printingKey(e);
			if (map.has(pk)) continue;
			map.set(pk, await this.plugin.price.refreshPrice(e.id, String(e.variant)));
		}
		return map;
	}

	/**
	 * Re-price a note's rows as they are now: cards may have come or gone while
	 * prices loaded. Call it inside the writer's queue. Returns false after a
	 * notice if the note could not be written.
	 */
	private async writePrices(
		file: TFile,
		market: Map<CardKey, number | undefined>,
		only?: (e: CollectionEntry) => boolean
	): Promise<boolean> {
		const { markdown: md, writer } = this.plugin;
		const reprice = (content: string): string => {
			const updated = md.autoSort(this.applyPrices(md.parseEntries(content), market, only));
			return md.replaceSection(content, updated) ?? content;
		};
		try {
			const content = await writer.read(file);
			if (reprice(content) !== content) await writer.modify(file, reprice);
			return true;
		} catch (err) {
			console.error("[pokemon-collection] failed to update prices", err);
			new Notice(`Could not update prices in ${file.basename}: ${errorText(err)}`, 10000);
			return false;
		}
	}

	/**
	 * New row prices: raw = market × condition multiplier; graded rows and
	 * rows without a market price keep their current (manual) price.
	 */
	private applyPrices(
		entries: CollectionEntry[],
		market: Map<CardKey, number | undefined>,
		only?: (e: CollectionEntry) => boolean
	): CollectionEntry[] {
		const md = this.plugin.markdown;
		return entries.map((e) => {
			if (e.grade || (only && !only(e))) return e;
			const price = this.plugin.price.rowPrice(
				market.get(md.printingKey(e)),
				e.condition,
				e.grade
			);
			return price === undefined ? e : { ...e, price, currency: this.plugin.price.currency };
		});
	}
}
