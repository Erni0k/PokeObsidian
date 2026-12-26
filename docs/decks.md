# Decks

**English** · [Polski](pl/decks.md)

Paste a deck list into a note to see which of its cards you own, which versions you own, and what the missing ones cost.

<picture><source media="(prefers-color-scheme: dark)" srcset="images/deck-dark.webp"><img src="images/deck-light.webp" alt="A deck with 49 of 60 cards owned and the price of the missing ones" width="620"></picture>

## Creating a deck

Run **Create deck**, enter a name and, if you have one, paste the deck list. The note is created in the `Decks` folder of your collection folder and holds a `pokemon-deck` block. You can also add the block to any note yourself:

````markdown
```pokemon-deck
Pokémon: 3
4 Dreepy TWM 128
4 Drakloak TWM 129
3 Dragapult ex TWM 130

Energy: 1
3 Basic {R} Energy SVE 2
```
````

To change the deck, edit the list in the block, or use the [Decks view](#the-decks-view).

## The Decks view

Open it with the layers icon in the ribbon or with **Open decks**. It lists every deck in your collection folder with the cards you own, how many are missing and what they cost. Click a name to open the note. **Create deck** makes a new one, with a pasted list if you have one.

**Edit** opens a deck in the view:

- **Add a card.** Search by its English name, with a number if you like, or by set code and number (`TWM 128`), and click a result to add one copy. Press Enter if a set code isn't found: the plugin then loads sets until one has it.
- **Change or remove a card** with the buttons in its row.
- **Add missing to wishlist** adds the cheapest version of each missing card to a [wishlist](lists.md). With several wishlists you pick one; without any, one is created. Copies already on the wishlist count, in any version that works the same, so running it again adds nothing. Two decks that miss the same card therefore don't add up on one wishlist. If some prices can't be loaded, you are told that a card may not be the cheapest version. The wishlist shows the usual price of a version, which can be lower than its cheapest offer.

Every change is written to the deck's block in the note, the same as if you had typed it. The rest of the note, comments, headings and lines the plugin can't read stay as they are, so a heading like `Pokémon: 10` keeps its old number. Lines that can't be read or found can only be changed in the note.

If a note has several `pokemon-deck` blocks, each is a deck of its own.

## Built decks

Turn on **Built** for a deck you have put together. Its cards are then in use: other decks no longer count them. A deck that is short of such a card shows which built deck has it. This is a property of the note, so you can also set it there:

```yaml
---
pokemon-deck-built: true
---
```

- Only decks in your collection folder can reserve cards. The property covers every deck in the note.
- If two built decks need the same copies, the first one by name gets them.
- Decks that aren't built don't reserve anything, so two of them can count the same free copy.

**Find trade candidates** keeps the cards your decks need, for all decks or only the built ones. → [Cards your decks need](lists.md#cards-your-decks-need)

## Copying a deck to TCG Live

**Copy for TCG Live**, in the block and in the Decks view's editor, puts the deck on the clipboard in the format of Pokémon TCG Live. Paste it into the game's deck import, or into a new deck here to get the same deck back.

- Lists from PokemonCard.io are translated: `4 Dreepy sv6-128` becomes `4 Dreepy TWM 128`. Promos, Trainer Gallery and other subset cards get the codes the game uses, like `PR-SV 44` and `CRZ-GG 59`.
- Each line keeps its version, even one you don't own. Comments are not copied.
- A card TCG Live's format has no code for, such as one of the first promos, is left out, and a message names the line. The same goes for lines that can't be read or loaded.
- If the version of a line isn't found, a line already in TCG Live's format is copied as written. For a trainer or energy from another list, a version that works the same is written instead. The message tells you.

The game may still refuse a card it doesn't have, like most cards from before Sun & Moon.

## Supported lists

| Source | Example line |
| --- | --- |
| Pokémon TCG Live (*Export* in the deck editor) | `4 Dreepy TWM 128`, `2 Bibarel CRZ-GG 25`, `3 Basic {R} Energy Energy 10` |
| PokemonCard.io | `4 Dreepy sv6-128` |

Headings (`Trainer: 35`, `Total Cards: 60`), empty lines and lines starting with `//` or `#` are skipped. Any other line that can't be read or found is shown as an error with its line number in the block.

The set code and number decide which card is counted. If they belong to another card than the name on the line, the block tells you. A trainer or energy whose set or number isn't found is looked up by its English name instead, because TCG Live has its own codes for some promo versions.

## Which copies count

- Every version that **works the same in play** counts, whatever its set, language, variant, condition or grade. If the list has Ultra Ball from one set and you own it from another, you have it.
- Cards with the same name that work differently don't count. There are several different *Charizard ex*, for example.
- Two versions of the same card in one list share the copies you own.
- Only collection notes count, not wishlists or trade lists. Copies in other [built decks](#built-decks) are reserved and don't count.
- A deck never changes the number or value of the cards in your collection.

**To check** marks versions that are probably the same card, but whose text differs or is incomplete on TCGdex, like many older trainers. They are not counted as owned. Compare their text with the current one to see if you can play them.

Japanese Pokémon are matched to their English versions. Japanese trainers and energy, and cards in Korean, Chinese, Indonesian and Thai, can't be matched and are not counted.

## What the block shows

- **How many cards on the list you own**, how many are missing or could not be found, and what the missing ones cost in their cheapest versions. Prices come from your [price source](prices.md#price-sources). If the cheapest offer for a version costs more than its usual price, the offer counts. Japanese versions and versions to check are left out.
- **Warnings** when the list doesn't have 60 cards, or has more than 4 cards with the same name (basic energy has no limit).
- **Each card** with the copies you own out of the copies the deck needs, the versions you own, [where you keep them](collection-table.md#locations) if their rows have a location, and, if copies are missing, the built decks that use them and the cheapest version to buy.
- **Standard legality**, for information only. A card is legal when any version that works the same is.

The block and the Decks view are redrawn when your cards or decks change. The first time a deck is shown, its cards are loaded from TCGdex. After that they come from the cache, so decks also work offline.
