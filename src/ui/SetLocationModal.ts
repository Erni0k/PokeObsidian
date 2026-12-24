import { Modal, Notice, Setting, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { CollectionEntry } from "../types";
import { errorText } from "../errors";
import { cleanLocation } from "../location";
import { LocationTarget, PickedRow, setLocation } from "../services/setLocation";
import { cards } from "./deckControls";
import { locationField } from "./locationField";

/** "Set location": for the card under the cursor or every card in the note. */
export class SetLocationModal extends Modal {
	private plugin: PokemonCollectionPlugin;
	private file: TFile;
	private entries: CollectionEntry[];
	/** The card under the cursor, if any. */
	private picked: PickedRow | null;
	private wholeNote: boolean;
	private location: string;
	private actionsEl!: HTMLElement;

	/** `index` is the position in `entries` of the card under the cursor, or -1. */
	constructor(plugin: PokemonCollectionPlugin, file: TFile, entries: CollectionEntry[], index: number) {
		super(plugin.app);
		this.plugin = plugin;
		this.file = file;
		this.entries = entries;
		this.picked = index < 0 ? null : { index, card: entries[index] };
		this.wholeNote = !this.picked;
		this.location = this.picked?.card.location ?? "";
	}

	onOpen(): void {
		const { contentEl, entries, file, picked } = this;
		contentEl.addClass("pokemon-collection-modal");
		contentEl.createEl("h3", { text: "Set location" });
		const scope = new Setting(contentEl).setName("Cards");
		const all = `Every card in ${file.basename} (${entries.length})`;
		if (picked) {
			const { name, variant, grade, condition } = picked.card;
			scope.addDropdown((dd) => {
				dd.selectEl.setAttribute("aria-label", "Cards");
				dd.addOptions({ card: `${name} (${variant}, ${grade || condition})`, note: all }).onChange((value) => {
					this.wholeNote = value === "note";
					this.renderActions();
				});
			});
		} else scope.setDesc(`${all}. For a single card, put the cursor on its row first.`);

		const field = locationField(contentEl, this.plugin, this.location, (v) => (this.location = v));
		window.setTimeout(() => field.controlEl.querySelector("input")?.focus(), 0);
		this.actionsEl = contentEl.createDiv();
		this.renderActions();
	}

	private renderActions(): void {
		const { actionsEl, entries, picked } = this;
		actionsEl.empty();
		const actions = new Setting(actionsEl);
		const button = (text: string, target: LocationTarget, main: boolean): void => {
			actions.addButton((b) => {
				b.setButtonText(text).onClick(() => void this.apply(target));
				if (main) b.setCta();
			});
		};
		if (picked && !this.wholeNote) {
			if (picked.card.location) actions.setDesc("Leave the field empty to remove the location.");
			button("Set location", picked, true);
		} else {
			const placed = entries.filter((e) => e.location).length;
			const empty = entries.length - placed;
			if (placed) actions.setDesc(`Cards with a location: ${placed} of ${entries.length}.`);
			if (empty) button(placed ? `Fill in the rest (${empty})` : `Set for ${cards(empty)}`, "empty", true);
			if (placed) button(`Replace all (${entries.length})`, "all", !empty);
		}
		actions.addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()));
	}

	private async apply(target: LocationTarget): Promise<void> {
		const place = cleanLocation(this.location);
		if (!place && (typeof target === "string" || !target.card.location)) {
			new Notice("Enter a location.");
			return;
		}
		this.close();
		try {
			const changed = await setLocation(this.plugin, this.file, this.location, target);
			const what = typeof target === "string" ? cards(changed) : target.card.name;
			new Notice(place ? `Set the location of ${what} to “${place}”.` : `Removed the location of ${what}.`);
		} catch (err) {
			console.error("[pokemon-collection] failed to set a location", err);
			new Notice(`Could not set the location: ${errorText(err)}.`, 10000);
		}
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
