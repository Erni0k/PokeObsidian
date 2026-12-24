import { Notice } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { buildEntryFromCard } from "../services/buildEntry";
import { defaultVariantForCard } from "../variants";
import { addedMessage } from "./addedMessage";
import { withListNote } from "./listNotes";

/** Add a copy of a card to a wishlist, in its usual variant unless one is given. Calls `onAdded` with the variant once it is there. */
export async function addToWishlist(
	plugin: PokemonCollectionPlugin,
	card: { id: string; name: string; lang: string; variant?: string },
	onAdded: (variant: string) => void
): Promise<void> {
	const full = await plugin.api.getCard(card.id, card.lang);
	if (!full) {
		new Notice(`Could not load ${card.name}. Check your connection.`);
		return;
	}
	const variant = card.variant ?? defaultVariantForCard(full);
	const entry = await buildEntryFromCard(plugin, full, variant, card.lang, 1, plugin.price.priceFor(full, variant));
	await withListNote(plugin, "wishlist", `Add ${card.name} to which wishlist?`, async (file) => {
		const added = { entry, qty: 1 };
		const path = await plugin.writer.insertCards(file.path, [added]);
		if (path === null) return;
		new Notice(addedMessage([added], [path]));
		onAdded(variant);
	});
}
