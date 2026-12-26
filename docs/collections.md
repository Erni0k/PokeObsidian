# Pokémon and illustrator collections

**English** · [Polski](pl/collections.md)

See every card of one Pokémon or one illustrator, across all sets: the ones you own and the ones you are missing.

<picture><source media="(prefers-color-scheme: dark)" srcset="images/collection-dark.webp"><img src="images/collection-light.webp" alt="Every Dragapult card, grouped by set, with the missing ones greyed out" width="620"></picture>

## Creating a collection note

Run **Show Pokémon or illustrator collection**, type a name and pick one of the suggestions, choose a language, and click **Open**. The plugin creates a note in `Pokemon/Collections/` with a collection block. You can also write the block yourself:

````markdown
```pokemon-collect
pokemon: Pikachu
```
````

````markdown
```pokemon-collect
illustrator: Mitsuhiro Arita
```
````

## Options

| Option | Values | Default |
| --- | --- | --- |
| `pokemon` | A name (`Pikachu`) or a Pokédex number (`25`). English names work in every language | — |
| `illustrator` | The name as TCGdex spells it; upper and lower case don't matter | — |
| `lang` | TCGdex language of the card list and prices | Preferred language |
| `mode` | `cards` or `master` — the list shown first | `cards` |
| `languages` | Which cards from your tables count as owned, by their Lang column: a list like `en, fr`, or `any` | The block's language |

The block needs either `pokemon` or `illustrator`.

## Which cards are listed

- **Pokémon** are looked up by Pokédex number, so the list has every card of that Pokémon whatever it is called: *Pikachu V*, *Surfing Pikachu* and the tag team *Pikachu & Zekrom GX* are all in the Pikachu collection. Mega Charizard and Charizard ex have the same number, so they are in one collection.
- If a name fits several Pokémon, the one with exactly that name is used: `Mew` is not Mewtwo. If there is none, as with `Nidoran`, the block lists the names you can use.
- **Illustrators** are matched by their full name. TCGdex has no illustrator for some cards, and those are left out.
- Cards from Pokémon TCG Pocket are left out, because they only exist in the app.
- A card that TCGdex doesn't have yet, or has without a Pokédex number, is missing from the list.

## Cards and master

- **Cards** — every card counts once. You own it if you have it in **any** variant.
- **Master** — every printing counts: each card × each of its variants (normal, reverse holo, holo, stamped …).

Cards are counted the same way as in the [set completion](set-completion.md) block. The block shows a progress bar for both, and the buttons **Cards** and **Master** choose what is listed.

## The list

Cards are grouped by set, from the newest to the oldest, with how many you own of each set. **All**, **Missing** and **Owned** choose which cards are shown. Long lists are drawn bit by bit as you scroll.

- **Owned cards** show your variants, the number of copies and the price from your tables. Click the image for the card's [price history](prices.md#price-history).
- **Missing cards** are greyed out. **Add to wishlist** puts one copy on your [wishlist](lists.md), in the variant shown, or in the usual one if the tile doesn't name a variant. If you have several wishlists, you pick one; if you have none, it is created. Cards that are already on a wishlist say so.

Which cards you own is re-read from your notes, so the block is up to date when they change.

## Prices of missing cards

The list itself takes up to three requests, but TCGdex only gives prices for one card at a time. That is why the block doesn't look them up by itself, and shows no cost until you click **Load prices**. For a popular Pokémon that is over 200 requests. The progress is shown, and **Stop** keeps the prices loaded so far.

The **cost to complete** is the sum of the missing cards' prices, each at its cheapest variant, or of the missing printings in master mode. Cards without a known price are counted separately. In master mode more cards can have something missing, so there may be more prices to load.

## Offline

The card list is cached like other TCGdex data, so a collection you have opened before also opens offline. Prices that were loaded are cached too: click **Load prices** again to show them.
