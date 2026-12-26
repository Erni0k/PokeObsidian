<div align="center">

<img src="docs/images/logo.svg" alt="Logo: a card binder in red and white" width="112">

# Pokemon Collection Manager

**Your Pokémon card collection, kept as plain Markdown in Obsidian**

[![Latest release](https://img.shields.io/github/v/release/Erni0k/PokemonCollectionManager?sort=semver&label=release)](https://github.com/Erni0k/PokemonCollectionManager/releases) ![Obsidian 1.5.0+](https://img.shields.io/badge/Obsidian-1.5.0%2B-7c3aed) ![Desktop and mobile](https://img.shields.io/badge/platform-desktop%20%7C%20mobile-lightgrey) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-support-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/erniok)

**English** · [Polski](README.pl.md)

[Quick start](#quick-start) · [Documentation](#documentation) · [Installation](#installation) · [Changelog](CHANGELOG.md)

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Erni0k/PokemonCollectionManager/HEAD/docs/images/hero-dark.webp"><img src="docs/images/hero-light.webp" alt="The dashboard, a binder page of the set 151 with missing cards greyed out, and a deck list" width="860"></picture>

</div>

Write down the cards you own in ordinary notes. The plugin looks up the card, its printings and its market price, and shows you what your collection is worth, which cards you are missing and which decks you can build.

Card data, images and prices come from the free [TCGdex API](https://tcgdex.dev/). You don't need an account or an API key.

## What it does

<table>
<tr>
<td width="50%" valign="top">

**Your collection is a table in a note**

Edit it by hand, sync it, version it. Add a card by name, by set code and number (`DRI 062`) or paste a whole list.

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Erni0k/PokemonCollectionManager/HEAD/docs/images/table-dark.webp"><img src="docs/images/table-light.webp" alt="A collection table in a note, with card images, set, number, condition, price and location" width="400"></picture>

</td>
<td width="50%" valign="top">

**See what it is worth**

Cardmarket or TCGplayer prices for each printing and condition, value over time and the biggest price moves.

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Erni0k/PokemonCollectionManager/HEAD/docs/images/dashboard-dark.webp"><img src="docs/images/dashboard-light.webp" alt="The dashboard with totals, value over time and the most valuable cards" width="400"></picture>

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Check which decks you can build**

Paste a list from Pokémon TCG Live. Reprints from other sets count, and missing cards show their cheapest price.

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Erni0k/PokemonCollectionManager/HEAD/docs/images/deck-dark.webp"><img src="docs/images/deck-light.webp" alt="A deck with 49 of 60 cards owned and the price of the missing ones" width="400"></picture>

</td>
<td width="50%" valign="top">

**Collect a set, a Pokémon or an illustrator**

Every card in one place, owned and missing, with your progress and a button to add a card to your wishlist.

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Erni0k/PokemonCollectionManager/HEAD/docs/images/collection-dark.webp"><img src="docs/images/collection-light.webp" alt="Every Dragapult card, grouped by set, with the missing ones greyed out" width="400"></picture>

</td>
</tr>
</table>

**Also included**

- **Notes that fill themselves.** New cards can be sorted into notes by rarity, by set or by your own path, and **Organize collection** does the same for the cards you already have.
- **Real printings.** Normal, reverse holo, holo, 1st Edition, stamped and jumbo cards are kept apart. Graded cards (PSA, CGC, BGS …) keep your own price.
- **Locations.** An optional column for where each card is, e.g. `Binder 2, p. 5`. Decks and trades show it too.
- **Wishlist and trade lists.** Find spare copies to trade without giving away cards your decks need.
- **CSV import and export.** Reads files from Collectr, TCGplayer and Cardmarket.
- **16 languages.** Japanese and other cards with their own sets are supported, and each language is counted separately.
- **Works offline** with the card data you have already loaded.

## Quick start

1. [Install](#installation) and enable the plugin.
2. Create a note in the `Pokemon` folder.
3. Open the command palette and run **Add card**.
4. Type `DRI 062` or a card name, pick the card and its printing, and click **Add to note**.
5. Run **Create dashboard note** to see your collection's statistics.

The table stays readable without the plugin:

```markdown
<!-- pokemon-collection:start -->
| Card | Set | Number | Variant | Cond | Grade | Lang | Qty | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Pikachu](https://www.cardmarket.com/…)<!--k:sv10-003:reverse:NM--> | Destined Rivals | 003 | reverse | NM |  | EN | 2 | €4.00 |
<!-- pokemon-collection:end -->
```

[Getting started](docs/getting-started.md) walks you through the rest.

## Documentation

**Your collection**

- [Getting started](docs/getting-started.md): your first note and your first card
- [Adding cards](docs/adding-cards.md): search, set codes, Cardmarket links, bulk add, manual cards
- [The collection table](docs/collection-table.md): columns, editing by hand, sorting, locations
- [Prices](docs/prices.md): price sources, conditions, graded cards, price history
- [Wishlist and trade lists](docs/lists.md): list types, moving cards, spare copies
- [CSV import and export](docs/csv.md): supported apps and column mapping

**Blocks and views**

- [Dashboard](docs/dashboard.md): `pokemon-dashboard`
- [Set completion](docs/set-completion.md): `pokemon-set`
- [Gallery and binder](docs/gallery.md): `pokemon-gallery`
- [Pokémon and illustrator collections](docs/collections.md): `pokemon-collect`
- [Decks](docs/decks.md): `pokemon-deck` and the Decks view

**Reference**

- [Commands](docs/commands.md) and [settings](docs/settings.md)
- [Troubleshooting and FAQ](docs/troubleshooting.md)
- [Data, network and privacy](docs/data-and-privacy.md)
- [Development](docs/development.md): building from source

## Installation

### From Community plugins (recommended)

Pokemon Collection Manager is available in the official Obsidian Community plugins directory:

1. Open **Settings → Community plugins** and turn off *Restricted mode* if it is on.
2. Click **Browse** and search for **Pokemon Collection Manager**.
3. Click **Install**, then **Enable**.

Updates arrive through Obsidian's built-in plugin updater (**Settings → Community plugins → Check for updates**).

### Manually

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/Erni0k/PokemonCollectionManager/releases/latest).
2. Copy them into `<your vault>/.obsidian/plugins/pokemon-collection/` (create the folder if needed).
3. Reload Obsidian and enable **Pokemon Collection Manager** in **Settings → Community plugins**.

### With BRAT (beta builds)

Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin, choose **Add beta plugin** and enter `Erni0k/PokemonCollectionManager`.

## Network use and privacy

The plugin needs an internet connection to look up cards and prices. It contacts:

- **`api.tcgdex.net`** — card, set and price data;
- **`assets.tcgdex.net`** — card images and set symbols, when they are shown.

Cardmarket links are only opened when you click them. Nothing about your vault or your collection is sent anywhere, and there is no telemetry, no account and no ads. Details: [Data, network and privacy](docs/data-and-privacy.md).

## Support and contributing

Bug reports and feature requests are welcome in [GitHub Issues](https://github.com/Erni0k/PokemonCollectionManager/issues). Please include your Obsidian version, platform and, if possible, the card or set involved. To build from source, see [Development](docs/development.md).

The plugin is free and always will be. If it helps you keep track of your cards, you can support its development on **[Ko-fi](https://ko-fi.com/erniok)** ☕

## License and disclaimer

Released under the [MIT License](LICENSE).

This is an unofficial fan project. It is not affiliated with, endorsed or sponsored by Nintendo, Creatures, GAME FREAK, The Pokémon Company, Cardmarket or TCGplayer. Pokémon and all related names are trademarks of their respective owners. Card data and images are provided by [TCGdex](https://tcgdex.dev/).
