import { Component, setIcon } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import type { Deck, DeckCard } from "../deck";
import type { DeckLine } from "../deckList";
import type { DeckPlace, ListedDeck } from "../services/DeckLibrary";
import { DeckCardSearch } from "./DeckCardSearch";
import { DeckDrawing } from "./DeckDrawing";
import { addMissingToWishlist, builtCheckbox, openNote, tryChange } from "./deckControls";
import { renderDeck } from "./deckRenderer";

function iconButton(parent: HTMLElement, icon: string, label: string): HTMLButtonElement {
	const button = parent.createEl("button", { cls: "clickable-icon", attr: { "aria-label": label } });
	setIcon(button, icon);
	return button;
}

/** Unlike `disabled`, this leaves the focus on the button. */
function setInactive(button: HTMLButtonElement, inactive: boolean): void {
	button.setAttribute("aria-disabled", String(inactive));
}

/** Run `action` on a click. Clicks while it runs do nothing. */
function onClickOnce(button: HTMLButtonElement, action: () => Promise<unknown>): void {
	let running = false;
	button.onclick = async () => {
		if (running) return;
		running = true;
		setInactive(button, true);
		try {
			await action();
		} finally {
			running = false;
			setInactive(button, false);
		}
	};
}

/** The parts of the header that change with the deck. */
interface DeckHead {
	title: HTMLElement;
	built: HTMLInputElement;
	addMissing: HTMLButtonElement;
}

/** Edits the list in a deck's note: search and add cards, change copies, remove cards. */
export class DeckEditorPane extends Component {
	private plugin: PokemonCollectionPlugin;
	private containerEl: HTMLElement;
	private place: DeckPlace;
	private onBack: () => void;
	private headEl!: HTMLElement;
	private deckEl!: HTMLElement;
	private head: DeckHead | null = null;
	/** The deck as last drawn. */
	private deck: Deck | null = null;
	private search!: DeckCardSearch;
	private drawing!: DeckDrawing;

	constructor(plugin: PokemonCollectionPlugin, containerEl: HTMLElement, place: DeckPlace, onBack: () => void) {
		super();
		this.plugin = plugin;
		this.containerEl = containerEl;
		this.place = place;
		this.onBack = onBack;
	}

	onload(): void {
		const back = this.containerEl.createEl("button", { cls: "pokemon-decks-back" });
		setIcon(back.createSpan(), "arrow-left");
		back.appendText("All decks");
		back.onclick = this.onBack;
		this.headEl = this.containerEl.createDiv();
		this.search = new DeckCardSearch(this.plugin, this.containerEl, (card) =>
			tryChange(`Could not add ${card.name}`, () => this.plugin.deckEditor.addCard(this.place, card))
		);
		this.register(() => this.search.cancel());
		this.deckEl = this.containerEl.createDiv({ cls: "pokemon-deck", text: "Loading deck…" });
		this.drawing = this.addChild(new DeckDrawing(this.plugin, this.deckEl, (wanted) => this.draw(wanted)));
		void this.drawing.redraw();
	}

	private async draw(wanted: () => boolean): Promise<void> {
		const counted = await this.plugin.deckLibrary.count(this.place);
		if (!wanted()) return;
		if (!counted) {
			this.onBack(); // the note or its deck is gone
			return;
		}
		const { listed, deck } = counted;
		this.head ??= this.createHead(listed);
		this.head.title.setText(listed.name);
		this.head.built.checked = listed.built;
		this.head.addMissing.toggle(deck.missing > 0);
		this.deck = deck;

		const restoreFocus = this.rememberFocus();
		// Draws everything but the prices at once.
		const prices = renderDeck(this.plugin, this.deckEl, deck, {
			wanted,
			retry: () => void this.drawing.redraw(),
			addControls: (row, card) => this.addControls(row, card),
		});
		restoreFocus();
		await prices;
	}

	/** Returns a function that puts the focus back on the same button of the redrawn deck. */
	private rememberFocus(): () => void {
		const { deckEl } = this;
		const focused = deckEl.doc.activeElement;
		const label = deckEl.contains(focused) && focused?.getAttribute("aria-label");
		if (!focused || !label) return () => undefined;
		const byKeyboard = focused.matches(":focus-visible");
		return () => {
			const same = Array.from(deckEl.querySelectorAll("button")).find((b) => b.getAttribute("aria-label") === label);
			if (same) same.focus();
			// After a tap this would open the keyboard of a phone.
			else if (byKeyboard) this.search.focus();
		};
	}

	private createHead(listed: ListedDeck): DeckHead {
		const { plugin, headEl } = this;
		const title = headEl.createEl("h3");
		const actions = headEl.createDiv({ cls: "pokemon-collection-actions" });
		const built = builtCheckbox(actions, plugin, listed);
		const note = actions.createEl("button", { text: "Open note" });
		note.onclick = () => openNote(plugin.app, listed.file);
		const addMissing = actions.createEl("button", { text: "Add missing to wishlist" });
		onClickOnce(addMissing, async () => {
			if (this.deck) await addMissingToWishlist(plugin, this.deck);
		});
		return { title, built, addMissing };
	}

	/** Copies of each line that asks for the card, and buttons to change them. */
	private addControls(row: HTMLElement, card: DeckCard): void {
		const lines = row.createDiv({ cls: "pokemon-decks-lines" });
		for (const line of card.lines) {
			const print = `${"code" in line.set ? line.set.code : line.set.id} ${line.number}`;
			const el = lines.createDiv({ cls: "pokemon-decks-line" });
			const less = iconButton(el, "minus", `Remove one ${card.name} ${print}`);
			if (line.count > 1) less.onclick = () => this.changeCopies(line, -1);
			else setInactive(less, true);
			el.createSpan({ cls: "pokemon-decks-copies", text: String(line.count) });
			iconButton(el, "plus", `Add one ${card.name} ${print}`).onclick = () => this.changeCopies(line, 1);
			el.createSpan({ cls: "pokemon-decks-print", text: print });
			const remove = iconButton(el, "trash-2", `Remove ${card.name} ${print} from the deck`);
			onClickOnce(remove, () =>
				tryChange(`Could not remove ${card.name}`, () => this.plugin.deckEditor.removeLine(this.place, line))
			);
		}
	}

	private changeCopies(line: DeckLine, change: number): void {
		void tryChange(`Could not change ${line.name}`, () =>
			this.plugin.deckEditor.changeCopies(this.place, line, change)
		);
	}
}
