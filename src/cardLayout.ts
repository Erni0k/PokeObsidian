import { normalizePath } from "obsidian";
import type { PokemonCollectionSettings } from "./settings";
import { rarityGroup } from "./rarity";
import { safeNoteName } from "./notes";

/** Where new cards go: the open note, or a note picked per card. */
export type CardLayout = "open-note" | "rarity" | "set" | "set-rarity" | "custom";

export const DEFAULT_CARD_TEMPLATE = "{set}/{rarity}";

/** Label and note template of each layout; null = no template of its own. */
export const CARD_LAYOUTS: Record<CardLayout, { label: string; template: string | null }> = {
	"open-note": { label: "Open note", template: null },
	rarity: { label: "By rarity", template: "{rarity}" },
	set: { label: "By set", template: "{set}" },
	"set-rarity": { label: "By set and rarity", template: "{set}/{rarity}" },
	custom: { label: "Custom path", template: null },
};

/** Stands in for a missing rarity or set. */
const UNSORTED = "Unsorted";

/** The card details a layout can sort by. */
export interface CardPlace {
	setName: string;
	/** As TCGdex spells it, in any language. */
	rarity?: string;
}

/** The note template of the chosen layout; null = the open note. */
export function layoutTemplate(
	settings: Pick<PokemonCollectionSettings, "cardLayout" | "cardTemplate">
): string | null {
	if (settings.cardLayout === "custom") return settings.cardTemplate.trim() || DEFAULT_CARD_TEMPLATE;
	// A layout this version doesn't know (edited data.json) means the open note.
	return CARD_LAYOUTS[settings.cardLayout]?.template ?? null;
}

/**
 * The note a card belongs in, relative to the collection folder and without
 * ".md": "{set}/{rarity}" → "Destined Rivals/Common".
 */
export function cardNoteName(template: string, card: CardPlace): string {
	const values: Record<string, string> = {
		"{set}": safeNoteName(card.setName) || UNSORTED,
		"{rarity}": safeNoteName(rarityGroup(card.rarity) ?? "") || UNSORTED,
	};
	return (
		template
			.replace(/\.md$/i, "")
			.split(/[\\/]/)
			.map((part) => safeNoteName(part.replace(/\{(?:set|rarity)\}/gi, (t) => values[t.toLowerCase()])))
			.filter(Boolean)
			.join("/") || UNSORTED
	);
}

/** Vault path of the note a card belongs in. */
export function cardNotePath(folder: string, template: string, card: CardPlace): string {
	return normalizePath(`${folder.trim()}/${cardNoteName(template, card)}.md`);
}
