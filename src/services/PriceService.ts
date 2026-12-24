import type PokemonCollectionPlugin from "../main";
import type {
	CardKey,
	TcgdexCardFull,
	TcgdexMarketPricing,
	TcgdexVariantDetailed,
	TcgplayerPrice,
} from "../types";
import { currencySymbol } from "../currency";
import { baseType, findDetail, oddSize, variantOptions } from "../variants";
import { DEFAULT_CONDITION_MULTIPLIERS, normalizeCondition } from "../condition";

/** What a printing sells for, and its cheapest offer if known. */
export interface Quote {
	price: number;
	low?: number;
}

const isPrice = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/** `prices` are tried in order, then the cheapest offer. */
function quoteOf(prices: unknown[], low: unknown): Quote | undefined {
	const price = [...prices, low].find(isPrice);
	return price === undefined ? undefined : { price, low: isPrice(low) ? low : undefined };
}

/**
 * A price provider abstracts *where* prices come from: Cardmarket (EUR) or
 * TCGplayer (USD), both read from the TCGdex card's `pricing` block.
 */
export interface PriceProvider {
	readonly id: PriceSourceId;
	readonly label: string;
	readonly currency: string;
	/** Per-unit market price for a specific variant of a card, if present. */
	priceFor(card: TcgdexCardFull, variant: string): number | undefined;
	/** The same price, with the cheapest offer from the same fields. */
	quoteFor(card: TcgdexCardFull, variant: string): Quote | undefined;
}

/**
 * Reads Cardmarket prices (EUR) for a variant.
 *
 * Pricing block: the variant's own `variants_detailed[].pricing` when it has
 * one, else the card-level pricing.
 *
 * Field set: Cardmarket's `-holo` fields price the *foil version* of a
 * product. So they are used for reverse holos, and for a holo only when the
 * same product also has a non-foil Normal printing. A holo-only card (e.g.
 * Base Set Charizard) is the product itself and is priced in the plain fields.
 * Order: trend → avg30 → avg → low, falling back to the other set if empty.
 */
export class CardmarketProvider implements PriceProvider {
	readonly id = "tcgdex-cardmarket" as const;
	readonly label = "Cardmarket";
	readonly currency = "EUR";

	priceFor(card: TcgdexCardFull, variant: string): number | undefined {
		return this.quoteFor(card, variant)?.price;
	}

	quoteFor(card: TcgdexCardFull, variant: string): Quote | undefined {
		const detail = findDetail(card, variant);
		const type = detail?.type ?? this.legacyType(card, variant);
		const cm = detail?.pricing?.cardmarket ?? card.pricing?.cardmarket;
		return this.fromCardmarket(cm, this.usesFoilFields(card, type, detail));
	}

	/** Type for a variant with no detailed printing (boolean-only cards, custom text). */
	private legacyType(card: TcgdexCardFull, variant: string): string {
		const t = baseType(variant);
		if (t) return t;
		// "firstEdition"/"promo"/custom: holo only if the card has no normal print.
		const v = card.variants ?? {};
		return v.holo && !v.normal && !/1st|first/i.test(variant) ? "holo" : "normal";
	}

	private usesFoilFields(
		card: TcgdexCardFull,
		type: string,
		detail: TcgdexVariantDetailed | undefined
	): boolean {
		if (type === "reverse") return true;
		if (type !== "holo") return false;
		const detailed = card.variants_detailed;
		if (detailed?.length) {
			const normals = detailed.filter((d) => d.type === "normal");
			if (!normals.length) return false;
			// Separate Cardmarket products → the holo is its own (non-foil) product.
			const id = detail?.pricing?.cardmarket?.idProduct;
			const normalIds = normals
				.map((d) => d.pricing?.cardmarket?.idProduct)
				.filter((x): x is number => typeof x === "number");
			if (id !== undefined && normalIds.length) return normalIds.includes(id);
			return true;
		}
		return !!card.variants?.normal;
	}

	private fromCardmarket(cm: TcgdexMarketPricing | undefined, foil: boolean): Quote | undefined {
		if (!cm) return undefined;
		const plain = quoteOf([cm.trend, cm.avg30, cm.avg], cm.low);
		const holo = quoteOf([cm["trend-holo"], cm["avg30-holo"], cm["avg-holo"]], cm["low-holo"]);
		return foil ? (holo ?? plain) : (plain ?? holo);
	}
}

/**
 * Reads TCGplayer prices (USD) from TCGdex `pricing.tcgplayer`, which has one
 * entry per printing: "normal", "reverse-holofoil", "holofoil", and for old
 * sets "1st-edition-holofoil" / "unlimited-holofoil" (and the "-normal"
 * pair). Field order: marketPrice → midPrice → lowPrice.
 *
 * A detailed printing's own `pricing.tcgplayer` wins; `null` there means
 * TCGplayer doesn't price that printing (e.g. shadowless) → no price, rather
 * than borrowing the unlimited one. A 1st Edition is only ever priced from a
 * "1st-edition-*" entry.
 */
export class TcgplayerProvider implements PriceProvider {
	readonly id = "tcgdex-tcgplayer" as const;
	readonly label = "TCGplayer";
	readonly currency = "USD";

	priceFor(card: TcgdexCardFull, variant: string): number | undefined {
		return this.quoteFor(card, variant)?.price;
	}

	quoteFor(card: TcgdexCardFull, variant: string): Quote | undefined {
		const detail = findDetail(card, variant);
		const own = detail?.pricing?.tcgplayer;
		if (detail?.pricing && own === null) return undefined;
		const tp = own ?? card.pricing?.tcgplayer ?? undefined;
		if (!tp) return undefined;

		const firstEd = detail
			? !!detail.stamp?.includes("1st-edition")
			: /1st|first/i.test(variant);
		const type = detail?.type ?? this.legacyType(card, variant);
		for (const key of this.keysFor(type, firstEd)) {
			const quote = this.pick(tp[key]);
			if (quote) return quote;
		}
		return undefined;
	}

	/** Candidate `pricing.tcgplayer` keys for a printing, best first. */
	keysFor(type: string, firstEd: boolean): string[] {
		if (type === "reverse") return ["reverse-holofoil"];
		const base = type === "holo" ? "holofoil" : "normal";
		if (firstEd) return [`1st-edition-${base}`, ...(base === "normal" ? ["1st-edition"] : [])];
		return [base, `unlimited-${base}`, ...(base === "normal" ? ["unlimited"] : [])];
	}

	private legacyType(card: TcgdexCardFull, variant: string): string {
		const t = baseType(variant);
		if (t) return t;
		const v = card.variants ?? {};
		return v.holo && !v.normal ? "holo" : "normal";
	}

	private pick(entry: unknown): Quote | undefined {
		if (!entry || typeof entry !== "object") return undefined;
		const e = entry as TcgplayerPrice;
		return quoteOf([e.marketPrice, e.midPrice], e.lowPrice);
	}
}

/** Price sources, keyed by the `priceProvider` setting. */
export type PriceSourceId = "tcgdex-cardmarket" | "tcgdex-tcgplayer";

export const PRICE_SOURCES: Record<PriceSourceId, PriceProvider> = {
	"tcgdex-cardmarket": new CardmarketProvider(),
	"tcgdex-tcgplayer": new TcgplayerProvider(),
};

export class PriceService {
	private plugin: PokemonCollectionPlugin;

	constructor(plugin: PokemonCollectionPlugin) {
		this.plugin = plugin;
	}

	/** The provider chosen in settings ("Price source"). */
	get provider(): PriceProvider {
		return PRICE_SOURCES[this.plugin.settings.priceProvider] ?? PRICE_SOURCES["tcgdex-cardmarket"];
	}

	/** Currency of the active source (EUR for Cardmarket, USD for TCGplayer). */
	get currency(): string {
		return this.provider.currency;
	}

	/** "€" / "$" for the active source. */
	get symbol(): string {
		return currencySymbol(this.currency);
	}

	/** "Cardmarket" / "TCGplayer". */
	get sourceLabel(): string {
		return this.provider.label;
	}

	/** Multiplier for a raw condition (NM = 1). */
	conditionMultiplier(condition: string | undefined): number {
		const c = normalizeCondition(condition);
		const m =
			this.plugin.settings.conditionMultipliers?.[c] ?? DEFAULT_CONDITION_MULTIPLIERS[c];
		return Number.isFinite(m) && m >= 0 ? m : 1;
	}

	/**
	 * A row's price from the market (NM) price: graded cards have no
	 * automatic price (undefined → the caller keeps the manual one); raw
	 * cards get market × condition multiplier, rounded to the cent.
	 */
	rowPrice(
		market: number | undefined,
		condition: string | undefined,
		grade: string | undefined
	): number | undefined {
		if (grade) return undefined;
		if (market === undefined) return undefined;
		return Math.round(market * this.conditionMultiplier(condition) * 100) / 100;
	}

	/** Per-unit price of a variant from already-fetched card details. */
	priceFor(card: TcgdexCardFull, variant: string): number | undefined {
		return this.provider.priceFor(card, variant);
	}

	/**
	 * A card's cheapest printing of playable size; undefined when none has a
	 * price. A printing that is rarely sold can have a trend far below its
	 * cheapest offer, so `price` is the higher of the two.
	 */
	cheapestVariant(card: TcgdexCardFull): { variant: string; price: number } | undefined {
		return variantOptions(card)
			.filter(({ detail }) => !detail || !oddSize(detail))
			.flatMap(({ value: variant }) => {
				const quote = this.provider.quoteFor(card, variant);
				return quote ? [{ variant, price: Math.max(quote.price, quote.low ?? 0) }] : [];
			})
			.sort((a, b) => a.price - b.price)[0];
	}

	/**
	 * Fetch the current price for a card id, update the meta cache, and return
	 * the per-unit price (or undefined if unavailable).
	 */
	async refreshPrice(id: string, variant: string): Promise<number | undefined> {
		const key: CardKey = `${id}:${variant}`;
		const prev = this.plugin.cache.getMeta(key);
		// Ids are per language (e.g. Japanese "SV2a-006"): fetch in the
		// language the card was added in, not just the preferred one.
		const lang = prev?.lang ?? this.plugin.settings.preferredLanguage ?? "en";
		// Always fetch fresh (stale cache is the offline fallback): a price
		// update served from the 24h cache would never record a change.
		const card = await this.plugin.api.getCard(id, lang, { force: true });
		if (!card) return undefined;
		const price = this.provider.priceFor(card, variant);
		const now = new Date().toISOString();
		const cardmarketUrl = await this.plugin.api.cardmarketUrlForCard(card, lang);

		await this.plugin.cache.putMeta(key, {
			id,
			lang,
			name: card.name,
			setName: card.set?.name ?? "",
			setCode: card.set?.id ?? "",
			rarity: card.rarity,
			image: card.image,
			setIcon: card.set?.symbol,
			cardUrl: this.plugin.api.cardPageUrl(id),
			marketPrice: price,
			currency: this.provider.currency,
			cardmarketId: card.pricing?.cardmarket?.idProduct,
			cardmarketUrl,
			lastPriceUpdate: now,
			dateAdded: prev?.dateAdded ?? now,
		});

		if (price !== undefined) {
			this.plugin.cache.addCardPoint(
				key,
				price,
				this.plugin.settings.priceHistoryPoints,
				this.provider.currency
			);
		}

		return price;
	}
}
