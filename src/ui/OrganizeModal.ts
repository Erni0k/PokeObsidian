import { Modal, Notice, Setting } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { CARD_LAYOUTS, CardLayout, DEFAULT_CARD_TEMPLATE, layoutTemplate } from "../cardLayout";
import { errorText } from "../errors";
import { count, noteName } from "../services/CollectionOrganizer";
import type { OrganizePlan, OrganizeResult } from "../services/CollectionOrganizer";


/** Adds a note's path to a cell; a long one breaks after a slash. */
function addPath(cell: HTMLElement, path: string, suffix = ""): void {
	noteName(path)
		.split("/")
		.forEach((part, i) => {
			if (i) {
				cell.append("/");
				cell.createEl("wbr");
			}
			cell.append(part);
		});
	cell.append(suffix);
}

/** A line of the result; `problem` marks what needs attention. */
interface ResultLine {
	text: string;
	problem?: boolean;
}

/** The lines that sum up a finished run. */
export function resultLines(plan: OrganizePlan, result: OrganizeResult): ResultLine[] {
	const { moved, before, after, failures } = result;
	const lines: ResultLine[] = [{ text: `Moved ${count(moved, "card")}.` }];
	if (after === undefined) {
		lines.push({ text: "Could not read your notes again to count the cards.", problem: true });
	} else if (after === before) {
		lines.push({ text: `Your collection has ${count(after, "card")}, the same as before.` });
	} else {
		lines.push({ text: `Your collection had ${count(before, "card")} and now has ${after}.`, problem: true });
	}
	if (!failures.length && moved < plan.cards) {
		lines.push({
			text: `${count(plan.cards - moved, "card")} changed after the preview and did not move. Run "Organize collection" again to sort what is left.`,
		});
	}
	return [...lines, ...failures.map((text) => ({ text, problem: true }))];
}

function nothingToMove(plan: OrganizePlan): string {
	if (!plan.notes) return "No collection notes with a card table found in the collection folder.";
	return plan.blocked.size ? "No cards to move." : "All cards are already in the right notes.";
}

/** "Organize collection": preview which cards go to which note, confirm, see the result. */
export class OrganizeModal extends Modal {
	private plugin: PokemonCollectionPlugin;
	/** Asks how to sort; only there when new cards go to the open note. */
	private picker?: HTMLElement;
	private body!: HTMLElement;
	/** Cancels the preview being prepared. */
	private preparing = new AbortController();
	private closed = false;

	constructor(plugin: PokemonCollectionPlugin) {
		super(plugin.app);
		this.plugin = plugin;
	}

	onOpen(): void {
		const { contentEl } = this;
		this.modalEl.addClass("pokemon-organize-modal");
		contentEl.addClass("pokemon-collection-modal");
		contentEl.createEl("h3", { text: "Organize collection" });
		const template = layoutTemplate(this.plugin.settings);
		if (template === null) {
			this.picker = contentEl.createDiv();
			this.addLayoutPicker(this.picker);
		}
		this.body = contentEl.createDiv();
		if (template !== null) void this.preview(template);
	}

	onClose(): void {
		this.closed = true;
		this.preparing.abort();
		this.contentEl.empty();
	}

	/** "Where new cards go" is the open note, so ask how to sort this time. */
	private addLayoutPicker(el: HTMLElement): void {
		const layout: { cardLayout: CardLayout; cardTemplate: string } = {
			cardLayout: "rarity",
			cardTemplate: this.plugin.settings.cardTemplate,
		};
		const reset = (): void => {
			this.preparing.abort();
			this.body.empty();
			path.settingEl.toggle(layout.cardLayout === "custom");
		};
		const show = (): void => {
			const template = layoutTemplate(layout);
			if (template !== null) void this.preview(template);
		};
		new Setting(el)
			.setName("Sort cards into notes")
			.setDesc('For this run only. The "Where new cards go" setting does not change.')
			.addDropdown((dd) => {
				for (const [id, { label }] of Object.entries(CARD_LAYOUTS)) {
					if (id !== "open-note") dd.addOption(id, label);
				}
				dd.setValue(layout.cardLayout).onChange((v) => {
					layout.cardLayout = v as CardLayout;
					reset();
				});
			});
		const path = new Setting(el)
			.setName("Note path")
			.setDesc("Use {set} and {rarity}. A slash makes a folder.")
			.addText((t) => {
				t.setPlaceholder(DEFAULT_CARD_TEMPLATE)
					.setValue(layout.cardTemplate)
					.onChange((v) => {
						layout.cardTemplate = v;
						reset();
					});
				t.inputEl.addEventListener("keydown", (e) => {
					if (e.key === "Enter" && !e.isComposing) {
						e.preventDefault();
						show();
					}
				});
			});
		path.settingEl.toggle(false);
		new Setting(el).addButton((b) => b.setButtonText("Preview").onClick(show));
	}

	private async preview(template: string): Promise<void> {
		this.preparing.abort();
		this.preparing = new AbortController();
		const { signal } = this.preparing;
		this.body.empty();
		const status = this.body.createDiv({ cls: "pokemon-collection-hint", text: "Reading your notes…" });
		try {
			const plan = await this.plugin.organizer.plan(
				template,
				(done, total) => status.setText(`Looking up rarities ${done}/${total}…`),
				signal
			);
			if (signal.aborted) return;
			this.body.empty();
			this.renderPlan(plan);
		} catch (err) {
			if (signal.aborted) return;
			console.error("[pokemon-collection] could not prepare the preview", err);
			this.body.empty();
			this.body.createDiv({
				cls: "pokemon-collection-error",
				text: `Could not read the collection: ${errorText(err)}`,
			});
		}
	}

	private renderPlan(plan: OrganizePlan): void {
		const el = this.body;
		const hint = (text: string): void => void el.createDiv({ cls: "pokemon-collection-hint", text });
		const targets = new Map(plan.moves.map((m) => [m.to, m.isNew]));
		const created = [...targets.values()].filter(Boolean).length;
		const sources = new Set(plan.moves.map((m) => m.from.path)).size;
		el.createDiv({
			cls: "pokemon-set-summary",
			text: plan.moves.length
				? `${count(plan.cards, "card")} will move from ${count(sources, "note")} to ${count(targets.size, "note")}${created ? ` (${created} new)` : ""}.`
				: nothingToMove(plan),
		});
		if (plan.unknownRarity) {
			hint(`No rarity found for ${count(plan.unknownRarity, "card")}, sorted as Unsorted. If you are offline, cancel and run this again when you are online.`);
		}
		for (const [to, cards] of plan.blocked) {
			hint(`${count(cards, "card")} will stay in place: ${noteName(to)} is a wishlist or trade list, or its properties can't be read.`);
		}
		if (!plan.moves.length) {
			new Setting(el).addButton((b) => b.setButtonText("Close").onClick(() => this.close()));
			return;
		}

		const table = el
			.createDiv({ cls: "pokemon-collection-results" })
			.createEl("table", { cls: "pokemon-organize-moves" });
		const head = table.createEl("thead").createEl("tr");
		for (const text of ["From", "To", "Cards"]) head.createEl("th", { text });
		const rows = table.createEl("tbody");
		for (const move of plan.moves) {
			const tr = rows.createEl("tr");
			addPath(tr.createEl("td"), move.from.path);
			addPath(tr.createEl("td"), move.to, move.isNew ? " (new)" : "");
			tr.createEl("td", { text: String(move.cards) });
		}

		new Setting(el)
			.setDesc("Emptied notes and the text around the tables are kept.")
			.addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()))
			.addButton((b) =>
				b
					.setButtonText(`Move ${count(plan.cards, "card")}`)
					.setCta()
					.onClick(() => void this.run(plan))
			);
		// Below the layout picker the buttons can be out of view.
		if (this.picker) el.scrollIntoView({ block: "end" });
	}

	/** Carry out the plan. Goes on when the window is closed; the result is then shown in a notice. */
	private async run(plan: OrganizePlan): Promise<void> {
		this.picker?.remove();
		const el = this.body;
		el.empty();
		const status = el.createDiv({ cls: "pokemon-collection-hint", text: "Moving cards…" });
		let lines: ResultLine[];
		try {
			const result = await this.plugin.organizer.run(plan, (done, total) =>
				status.setText(`Moving cards ${done}/${total}…`)
			);
			lines = resultLines(plan, result);
		} catch (err) {
			console.error("[pokemon-collection] could not organize the collection", err);
			const text = `Could not organize the collection: ${errorText(err)}`;
			lines = [{ text, problem: true }];
		}
		if (this.closed) {
			const problem = lines.some((line) => line.problem);
			new Notice(createFragment((f) => this.renderResult(f, lines)), problem ? 0 : 8000);
			return;
		}
		el.empty();
		this.renderResult(el, lines);
		new Setting(el).addButton((b) => b.setButtonText("Close").onClick(() => this.close()));
	}

	private renderResult(el: Node, lines: ResultLine[]): void {
		const list = el.createDiv({ cls: "pokemon-organize-result" });
		for (const { text, problem } of lines) {
			list.createDiv({ text, cls: problem ? "pokemon-collection-error" : "" });
		}
	}
}
