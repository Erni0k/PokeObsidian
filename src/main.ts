import { Plugin } from "obsidian";
import {
	DEFAULT_SETTINGS,
	PokemonCollectionSettings,
	PokemonCollectionSettingTab,
} from "./settings";
import { ApiService } from "./services/ApiService";
import { CacheService } from "./services/CacheService";
import { PriceService } from "./services/PriceService";
import { CollectionService } from "./services/CollectionService";
import { SetIndexService } from "./services/SetIndexService";
import { SetCompletionService } from "./services/SetCompletionService";
import { SubjectService } from "./services/SubjectService";
import { CsvImportService } from "./services/CsvImportService";
import { NoteWriter } from "./services/NoteWriter";
import { CollectionOrganizer } from "./services/CollectionOrganizer";
import { CardEquivalenceService } from "./services/CardEquivalenceService";
import { DeckService } from "./services/DeckService";
import { DeckLibrary } from "./services/DeckLibrary";
import { DeckEditor } from "./services/DeckEditor";
import { MarkdownParser } from "./parser/MarkdownParser";
import { CommandController } from "./commands";
import { DashboardBlock } from "./ui/DashboardBlock";
import { SetCompletionBlock } from "./ui/SetCompletionBlock";
import { CollectBlock } from "./ui/CollectBlock";
import { CardHistoryBlock } from "./ui/CardHistory";
import { GalleryBlock } from "./ui/GalleryBlock";
import { DeckBlock } from "./ui/DeckBlock";
import { DECKS_VIEW, DecksView, openDecks } from "./ui/DecksView";
import { registerTableSort } from "./ui/tableSort";

/** Legacy sidebar view type — detached on load so old leaves don't error. */
const LEGACY_DASHBOARD_VIEW_TYPE = "pokemon-collection-dashboard";

export default class PokemonCollectionPlugin extends Plugin {
	settings!: PokemonCollectionSettings;

	cache!: CacheService;
	api!: ApiService;
	price!: PriceService;
	collection!: CollectionService;
	setIndex!: SetIndexService;
	setCompletion!: SetCompletionService;
	subjects!: SubjectService;
	csvImport!: CsvImportService;
	markdown!: MarkdownParser;
	writer!: NoteWriter;
	organizer!: CollectionOrganizer;
	equivalence!: CardEquivalenceService;
	decks!: DeckService;
	deckLibrary!: DeckLibrary;
	deckEditor!: DeckEditor;

	commands!: CommandController;
	private autoUpdateHandle: number | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();

		// Services (order matters: cache is a dependency of the others).
		this.cache = new CacheService(this);
		await this.cache.load();
		this.api = new ApiService(this);
		this.price = new PriceService(this);
		this.markdown = new MarkdownParser(this);
		this.collection = new CollectionService(this);
		this.writer = new NoteWriter(this);
		this.organizer = new CollectionOrganizer(this);
		this.equivalence = new CardEquivalenceService(this);
		this.decks = new DeckService(this);
		this.deckLibrary = new DeckLibrary(this);
		this.deckLibrary.watch();
		this.deckEditor = new DeckEditor(this);
		this.setIndex = new SetIndexService(this);
		await this.setIndex.load();
		this.setCompletion = new SetCompletionService(this);
		await this.setCompletion.load();
		this.subjects = new SubjectService(this);
		this.csvImport = new CsvImportService(this);

		// Commands.
		this.commands = new CommandController(this);
		this.commands.register();

		// Clean up any leftover sidebar dashboard leaf from older versions.
		this.app.workspace.detachLeavesOfType(LEGACY_DASHBOARD_VIEW_TYPE);

		// In-note dashboard: ```pokemon-dashboard code blocks.
		this.registerMarkdownCodeBlockProcessor(
			"pokemon-dashboard",
			async (_source, el, ctx) => {
				const child = new DashboardBlock(this, el);
				ctx.addChild(child);
				await child.render();
			}
		);

		// Set completion: ```pokemon-set DRI``` code blocks.
		this.registerMarkdownCodeBlockProcessor(
			"pokemon-set",
			async (source, el, ctx) => {
				const child = new SetCompletionBlock(this, el, source);
				ctx.addChild(child);
				await child.render();
			}
		);

		// Every card of a Pokémon or an illustrator: ```pokemon-collect```.
		this.registerMarkdownCodeBlockProcessor("pokemon-collect", async (source, el, ctx) => {
			const child = new CollectBlock(this, el, source);
			ctx.addChild(child);
			await child.render();
		});

		// Price chart of one card: ```pokemon-card sv10-021:normal```.
		this.registerMarkdownCodeBlockProcessor("pokemon-card", (source, el, ctx) => {
			const child = new CardHistoryBlock(this, el, source);
			ctx.addChild(child);
			child.render();
		});

		// Card gallery / binder: ```pokemon-gallery```.
		this.registerMarkdownCodeBlockProcessor(
			"pokemon-gallery",
			async (source, el, ctx) => {
				const child = new GalleryBlock(this, el, source, ctx.sourcePath);
				ctx.addChild(child);
				await child.render();
			}
		);

		// Deck list with owned and missing cards: ```pokemon-deck```.
		this.registerMarkdownCodeBlockProcessor("pokemon-deck", async (source, el, ctx) => {
			const child = new DeckBlock(this, el, source, ctx);
			ctx.addChild(child);
			await child.render();
		});

		// Decks view: every deck, and an editor for each.
		this.registerView(DECKS_VIEW, (leaf) => new DecksView(leaf, this));
		this.addRibbonIcon("layers", "Open decks", () => void openDecks(this.app));

		// Clickable column headers to sort collection tables in Reading view.
		registerTableSort(this);

		this.addSettingTab(new PokemonCollectionSettingTab(this.app, this));

		this.restartAutoUpdate();
	}

	onunload(): void {
		void this.cache.flush();
		if (this.autoUpdateHandle !== null) {
			window.clearInterval(this.autoUpdateHandle);
			this.autoUpdateHandle = null;
		}
	}

	async loadSettings(): Promise<void> {
		const saved = (await this.loadData()) as Partial<PokemonCollectionSettings> | null;
		this.settings = Object.assign({}, DEFAULT_SETTINGS, saved);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.deckLibrary.reset();
	}

	/** (Re)start the optional auto price-update interval based on settings. */
	restartAutoUpdate(): void {
		if (this.autoUpdateHandle !== null) {
			window.clearInterval(this.autoUpdateHandle);
			this.autoUpdateHandle = null;
		}
		const minutes = this.settings.autoUpdateIntervalMinutes;
		if (minutes > 0) {
			this.autoUpdateHandle = window.setInterval(
				() => void this.commands.updateAllPrices(),
				minutes * 60 * 1000
			);
			this.registerInterval(this.autoUpdateHandle);
		}
	}
}
