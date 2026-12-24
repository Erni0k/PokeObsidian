import type PokemonCollectionPlugin from "../main";
import type { TcgdexCardFull } from "../types";
import { CardSlots, withPrices } from "../completion";
import { mapParallel, REQUESTS_AT_ONCE } from "../parallel";

/** Stop after this many cards in a row fail to load, as they do offline. */
const MAX_FAILURES = 6;

/** Looks up prices card by card, which is the only way TCGdex has them, for as long as they are wanted. */
export class PriceLookup {
	/** How far a running lookup is. */
	progress: { done: number; total: number } | null = null;
	/** Whether some cards could not be loaded the last time. */
	failed = false;
	private plugin: PokemonCollectionPlugin;
	private lang: string;
	private cards = new Map<string, TcgdexCardFull>();
	private stopped = false;

	constructor(plugin: PokemonCollectionPlugin, lang: string) {
		this.plugin = plugin;
		this.lang = lang;
	}

	/** Whether a card was looked up. It may still have no price. */
	has(id: string): boolean {
		return this.cards.has(id);
	}

	/** `cards` with the prices found so far. */
	withPrices<T extends CardSlots>(cards: T[]): T[] {
		return cards.map((slots) => {
			const card = this.cards.get(slots.id);
			return card ? withPrices(slots, (variant) => this.plugin.price.priceFor(card, variant)) : slots;
		});
	}

	/** Resolves when all of `ids` were tried, or it was stopped. */
	async start(ids: string[], onProgress: () => void): Promise<void> {
		const progress = (this.progress = { done: 0, total: ids.length });
		this.stopped = false;
		this.failed = false;
		let failures = 0;
		await mapParallel(ids, REQUESTS_AT_ONCE, async (id) => {
			if (this.stopped || failures >= MAX_FAILURES) return;
			const card = await this.plugin.api.getCard(id, this.lang);
			if (card) this.cards.set(id, card);
			else this.failed = true;
			failures = card ? 0 : failures + 1;
			progress.done++;
			onProgress();
		});
		this.progress = null;
	}

	stop(): void {
		this.stopped = true;
	}
}
