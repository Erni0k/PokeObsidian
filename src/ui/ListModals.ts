import { App, FuzzySuggestModal, Modal, Notice, Setting, TFile } from "obsidian";
import type { ListType } from "../services/CollectionService";

/** Pick one note out of a list (fuzzy search by path). */
export class NotePickerModal extends FuzzySuggestModal<TFile> {
	private files: TFile[];
	private onChoose: (file: TFile) => void;

	constructor(app: App, files: TFile[], placeholder: string, onChoose: (file: TFile) => void) {
		super(app);
		this.files = files;
		this.onChoose = onChoose;
		this.setPlaceholder(placeholder);
	}

	getItems(): TFile[] {
		return this.files;
	}

	getItemText(file: TFile): string {
		return file.path.replace(/\.md$/, "");
	}

	onChooseItem(file: TFile): void {
		this.onChoose(file);
	}
}

/** Ask for a list type and a note name. */
export class CreateListNoteModal extends Modal {
	private onCreate: (type: ListType, name: string) => void;
	private type: ListType;
	private name: string;
	private nameEdited = false;

	constructor(app: App, onCreate: (type: ListType, name: string) => void, type: ListType = "wishlist") {
		super(app);
		this.onCreate = onCreate;
		this.type = type;
		this.name = defaultListName(type);
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.createEl("h3", { text: "Create wishlist / trade note" });
		let nameInput: HTMLInputElement | undefined;

		new Setting(contentEl).setName("List type").addDropdown((dd) => {
			dd.addOption("wishlist", "Wishlist (cards you want)");
			dd.addOption("trade", "Trade (cards you offer)");
			dd.setValue(this.type).onChange((v) => {
				this.type = v as ListType;
				if (!this.nameEdited && nameInput) {
					this.name = defaultListName(this.type);
					nameInput.value = this.name;
				}
			});
		});

		new Setting(contentEl).setName("Note name").addText((t) => {
			nameInput = t.inputEl;
			t.setValue(this.name).onChange((v) => {
				this.name = v;
				this.nameEdited = true;
			});
			t.inputEl.addEventListener("keydown", (e) => {
				if (e.key === "Enter" && !e.isComposing) {
					e.preventDefault();
					this.submit();
				}
			});
		});

		new Setting(contentEl).addButton((b) =>
			b
				.setButtonText("Create")
				.setCta()
				.onClick(() => this.submit())
		);
	}

	private submit(): void {
		const name = this.name.trim();
		if (!name) {
			new Notice("Enter a note name.");
			return;
		}
		this.close();
		this.onCreate(this.type, name);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

export function defaultListName(type: ListType): string {
	return type === "wishlist" ? "Wishlist" : type === "trade" ? "Trade" : "Collection";
}
