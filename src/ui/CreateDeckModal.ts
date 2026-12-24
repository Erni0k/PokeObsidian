import { Modal, Notice, Setting, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { errorText } from "../errors";
import { safeNoteName } from "../notes";

/** Asks for the name of a deck and, if there is one, its list. */
export class CreateDeckModal extends Modal {
	private plugin: PokemonCollectionPlugin;
	private onCreated: (file: TFile) => void;
	private name = "";
	private list = "";
	private busy = false;

	constructor(plugin: PokemonCollectionPlugin, onCreated: (file: TFile) => void) {
		super(plugin.app);
		this.plugin = plugin;
		this.onCreated = onCreated;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.addClass("pokemon-collection-modal");
		contentEl.createEl("h3", { text: "Create deck" });

		const name = new Setting(contentEl).setName("Deck name").addText((t) => {
			t.onChange((v) => (this.name = v));
			t.inputEl.addEventListener("keydown", (e) => {
				if (e.key !== "Enter" || e.isComposing) return;
				e.preventDefault();
				void this.submit();
			});
			t.inputEl.setAttribute("aria-labelledby", "pokemon-deck-name-label");
		});
		name.nameEl.id = "pokemon-deck-name-label";

		const listSetting = new Setting(contentEl)
			.setName("Deck list")
			.setDesc("Optional. A list exported from TCG Live or PokemonCard.io.");
		listSetting.nameEl.id = "pokemon-deck-list-label";
		const list = contentEl.createEl("textarea", {
			cls: "pokemon-collection-bulk",
			attr: { "aria-labelledby": "pokemon-deck-list-label", rows: "10", placeholder: "4 Dreepy TWM 128\n4 Drakloak TWM 129\n3 Dragapult ex TWM 130" },
		});
		list.addEventListener("input", () => (this.list = list.value));

		new Setting(contentEl).addButton((b) =>
			b
				.setButtonText("Create")
				.setCta()
				.onClick(() => void this.submit())
		);
	}

	private async submit(): Promise<void> {
		if (this.busy) return; // no double submit
		if (!safeNoteName(this.name)) {
			new Notice("Enter a deck name.");
			return;
		}
		this.busy = true;
		let file: TFile;
		try {
			file = await this.plugin.decks.create(this.name, this.list);
		} catch (err) {
			new Notice(`Could not create the deck: ${errorText(err)}.`);
			return;
		} finally {
			this.busy = false;
		}
		this.close();
		this.onCreated(file);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
