import { AbstractInputSuggest, ButtonComponent, Modal, Notice, Setting, TFile } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { errorText } from "../errors";
import { SUPPORTED_LANGUAGES } from "../settings";
import type { Subject } from "../subject";
import { setInactive } from "./deckControls";

interface Suggestion {
	subject: Subject;
	detail: string;
}

/** Suggests Pokémon and illustrators by name. */
class SubjectSuggest extends AbstractInputSuggest<Suggestion> {
	private plugin: PokemonCollectionPlugin;
	private lang: () => string;
	private onPick: (subject: Subject) => void;

	constructor(plugin: PokemonCollectionPlugin, inputEl: HTMLInputElement, lang: () => string, onPick: (subject: Subject) => void) {
		super(plugin.app, inputEl);
		this.plugin = plugin;
		this.lang = lang;
		this.onPick = onPick;
	}

	getSuggestions(query: string): Promise<Suggestion[]> {
		return this.plugin.subjects.suggest(query, this.lang());
	}

	renderSuggestion({ subject, detail }: Suggestion, el: HTMLElement): void {
		el.createDiv({ text: subject.text });
		el.createEl("small", { cls: "pokemon-collection-result-meta", text: detail });
	}

	selectSuggestion({ subject }: Suggestion): void {
		this.setValue(subject.text);
		this.close();
		this.onPick(subject);
	}
}

/** Asks for a Pokémon or an illustrator, and creates or finds the note with their cards. */
export class CollectModal extends Modal {
	private plugin: PokemonCollectionPlugin;
	private onNote: (file: TFile) => void;
	private lang: string;
	private text = "";
	/** The suggestion that was picked, until the text changes. */
	private picked: Subject | undefined;
	private openButton!: ButtonComponent;
	private busy = false;

	constructor(plugin: PokemonCollectionPlugin, onNote: (file: TFile) => void) {
		super(plugin.app);
		this.plugin = plugin;
		this.onNote = onNote;
		this.lang = plugin.settings.preferredLanguage || "en";
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.addClass("pokemon-collection-modal");
		contentEl.createEl("h3", { text: "Show Pokémon or illustrator collection" });

		new Setting(contentEl)
			.setName("Name")
			.setDesc("A Pokémon, its Pokédex number, or an illustrator.")
			.addText((t) => {
				t.setPlaceholder("Pikachu").onChange((v) => {
					this.text = v;
					this.picked = undefined;
				});
				t.inputEl.setAttribute("aria-label", "Name");
				new SubjectSuggest(
					this.plugin,
					t.inputEl,
					() => this.lang,
					(subject) => {
						this.text = subject.text;
						this.picked = subject;
					}
				);
				t.inputEl.addEventListener("keydown", (e) => {
					if (e.key !== "Enter" || e.isComposing) return;
					e.preventDefault();
					// Let a highlighted suggestion be picked first.
					window.setTimeout(() => void this.submit(), 0);
				});
				window.setTimeout(() => t.inputEl.focus(), 0);
			});

		new Setting(contentEl).setName("Language").addDropdown((dd) => {
			for (const l of SUPPORTED_LANGUAGES) dd.addOption(l, l.toUpperCase());
			dd.setValue(this.lang).onChange((v) => (this.lang = v));
			dd.selectEl.setAttribute("aria-label", "Language");
		});

		new Setting(contentEl).addButton((b) => {
			this.openButton = b;
			b.setCta().onClick(() => void this.submit());
		});
		this.setBusy(false);
	}

	private setBusy(busy: boolean): void {
		this.busy = busy;
		this.openButton.setButtonText(busy ? "Opening…" : "Open");
		setInactive(this.openButton.buttonEl, busy);
	}

	private async submit(): Promise<void> {
		const text = this.text.trim();
		if (!text) {
			new Notice("Enter a Pokémon or an illustrator first.");
			return;
		}
		if (this.busy) return;
		this.setBusy(true);
		try {
			const note = await this.plugin.subjects.noteFor(this.picked ?? text, this.lang);
			this.close();
			this.onNote(note);
		} catch (err) {
			new Notice(`Could not open the collection: ${errorText(err)}.`, 10000);
		} finally {
			this.setBusy(false);
		}
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
