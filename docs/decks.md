# Decks

Paste a deck list into a note to see which of its cards you own, which versions you own, and what the missing ones cost.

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

To change the deck, edit the list in the block.

## Supported lists

| Source | Example line |
| --- | --- |
| Pokémon TCG Live (*Export* in the deck editor) | `4 Dreepy TWM 128` |
| PokemonCard.io | `4 Dreepy sv6-128` |

Headings (`Trainer: 35`, `Total Cards: 60`), empty lines and lines starting with `//` or `#` are skipped. Any other line that can't be read or found is shown as an error with its line number in the block.

The set code and number decide which card is counted. If they belong to another card than the name on the line, the block tells you. A trainer or energy whose set or number isn't found is looked up by its English name instead, because TCG Live has its own codes for some promo versions.

## Which copies count

- Every version that **works the same in play** counts, whatever its set, language, variant, condition or grade. If the list has Ultra Ball from one set and you own it from another, you have it.
- Cards with the same name that work differently don't count. There are several different *Charizard ex*, for example.
- Two versions of the same card in one list share the copies you own.
- Only collection notes count, not wishlists or trade lists. Copies are not reserved, so two decks can count the same copy.
- A deck never changes the number or value of the cards in your collection.

**To check** marks versions that are probably the same card, but whose text differs or is incomplete on TCGdex, like many older trainers. They are not counted as owned. Compare their text with the current one to see if you can play them.

Japanese Pokémon are matched to their English versions. Japanese trainers and energy, and cards in Korean, Chinese, Indonesian and Thai, can't be matched and are not counted.

## What the block shows

- **How many cards on the list you own**, how many are missing or could not be found, and what the missing ones cost in their cheapest versions. Prices come from your [price source](prices.md#price-sources). Japanese versions and versions to check are left out.
- **Warnings** when the list doesn't have 60 cards, or has more than 4 cards with the same name (basic energy has no limit).
- **Each card** with the copies you own out of the copies the deck needs, the versions you own and the cheapest version to buy.
- **Standard legality**, for information only. A card is legal when any version that works the same is.

The block is redrawn when your collection notes change. The first time a deck is shown, its cards are loaded from TCGdex. After that they come from the cache, so the block also works offline.
