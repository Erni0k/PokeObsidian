# Wishlist and trade lists

**English** · [Polski](pl/lists.md)

Besides the cards you own, you can keep lists of cards you want and cards you offer for trade. They use the same table format and the same commands to add cards.

## List types

A note's list type is set in its frontmatter:

```yaml
---
pokemon-list: wishlist
---
```

| `pokemon-list` | Meaning |
| --- | --- |
| *(missing)* or `collection` | Cards you own — the default for every note |
| `wishlist` | Cards you want to get |
| `trade` | Cards you offer for trade |

The fastest way to create one is **Create wishlist / trade note**: pick the type and a name, and the plugin creates the note with the frontmatter and an empty table in your collection folder.

To add cards to a list, open it and use any of the [add commands](adding-cards.md). An open wishlist or trade list always receives the cards, whatever *Where new cards go* is set to.

The [Decks view](decks.md#the-decks-view) can add the cards a deck is missing to a wishlist, and so can a [Pokémon or illustrator collection](collections.md#the-list) with the cards missing there.

## How lists are counted

- The dashboard's statistics and charts, the value snapshot and the gallery in `folder` mode count only **collection** notes.
- Wishlists and trade lists get their own dashboard tiles: *Wishlist · N cards · cost €X* and *Trade · N cards · value €X*.
- The same card on a collection note and a wishlist is counted separately in each.
- **Update all collection prices** re-prices every list, so the wishlist cost stays current.

## Moving a card from a wishlist to your collection

When you get a card from your wishlist:

1. Open the wishlist note in Editing view and put the cursor on the card's row.
2. Run **Move card to collection** and pick the collection note.

The card is added to that note (merged into an existing row with the same card, variant, condition, grade and language) and removed from the wishlist. If the row has a [location](collection-table.md#locations), it is kept, next to the location of the row it is merged into.

## Finding trade candidates

Run **Find trade candidates** to list every collection card you own **more than once** in the same language, with the number of spare copies and their value. One copy of each card always stays, and so do the cards your [decks](#cards-your-decks-need) need. Click **Add to trade note…** to write the spare copies into a trade note:

- If you have no trade note, one named *Trade* is created.
- If you have exactly one, it is used; with several, you pick one.

If your cards have a [location](collection-table.md#locations), it is shown under each card and written to rows of the trade note that have none. A row that already has one keeps it, so change it there too when you move the cards.

The trade note's quantity is set to the number of spare copies, so you can run the command again at any time to bring it up to date. A card you own more than once but whose copies are all needed by decks is taken off the trade note. Other rows stay as they are.

### Cards your decks need

If you have [decks](decks.md) in your collection folder (decks elsewhere don't count), the copies they need are not spare. Under each card you see how many copies stay and for which decks, for example *Keep 4 for Dragapult*. With **Keep cards for** you choose between all decks (the default) and [built decks](decks.md#built-decks) only.

- **Any version that works the same counts**, as it does in the deck. If a deck needs 4 Ultra Ball and you own 3 each of two versions, 4 of the 6 stay. The cheapest versions stay first, and those without a price in your current currency last.
- **The copy that always stays counts too.** With 5 copies and a deck that needs 4, you have 1 to trade.
- **Built decks each keep their own copies. Decks that aren't built share them**, because they don't reserve cards. Two unbuilt decks with 4 Ultra Ball each keep 4 copies, two built ones keep 8. Trading the spare copies doesn't change how many cards these decks say you own.
- **To check** marks a card that may be another version of one a deck is still missing. It is not kept, so compare its text before you trade it.
- If some cards of a deck are unknown, because they could not be loaded or a line of its list can't be read, the window names the deck and the lines. Copies the deck needs may then be listed as spare. **Retry** loads the cards again.
