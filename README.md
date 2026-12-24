# Pokemon Collection Manager

Track your Pokémon Trading Card Game collection in plain Markdown, right inside your Obsidian vault — with card search, variant detection, live market prices, set completion, a gallery view and a dashboard.

[![Latest release](https://img.shields.io/github/v/release/Erni0k/PokeObsidian?sort=semver)](https://github.com/Erni0k/PokeObsidian/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Obsidian 1.5.0+](https://img.shields.io/badge/Obsidian-1.5.0%2B-7c3aed)
![Desktop and mobile](https://img.shields.io/badge/platform-desktop%20%7C%20mobile-lightgrey)
[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-support-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/erniok)

Card data, images and prices come from the free, open [TCGdex API](https://tcgdex.dev/). No account or API key is needed.

<p align="center">
  <img src="docs/images/dashboard.png" alt="The dashboard: collection statistics, value over time and the most valuable cards" width="620">
</p>

---

## Highlights

- **Your data stays Markdown.** Every collection is an ordinary table in an ordinary note. Edit it by hand, sync it, version it — the plugin only touches the region between its own markers.
- **Fast card entry.** Search by name, jump straight to a card with its set code and number (`DRI 062`), paste a Cardmarket link, or bulk-add a whole list in one go — even mixing languages (`sv7 055 JA`).
- **Notes that fill themselves.** Add cards to the note you have open, or let the plugin sort them into notes by rarity, by set or by your own path. **Organize collection** does the same for the cards you already have, after a preview.
- **Real variants.** Only the printings a card actually has are offered (Normal, Reverse Holo, Holo, 1st Edition, Shadowless, stamped, jumbo …), plus free-text custom variants.
- **Market prices.** Cardmarket (EUR) or TCGplayer (USD), priced per variant and adjusted for condition. Graded slabs (PSA, CGC, BGS …) keep your own price.
- **Locations.** An optional column for where you keep each card, e.g. `Binder 2, p. 5`. Decks and trade candidates show it too.
- **Set completion.** Regular and master-set progress, the missing cards and the cost to complete.
- **Pokémon and illustrator collections.** Every card of one Pokémon or one illustrator across all sets, owned and missing, with your progress and a button to add missing cards to a wishlist.
- **Decks.** Paste a list from Pokémon TCG Live or PokemonCard.io to see which cards you own, counting reprints from other sets, and what the missing ones cost. The Decks view lists all your decks, edits them, reserves the cards of the ones you have built, adds missing cards to a wishlist and copies a deck for TCG Live.
- **Dashboard, gallery and price history.** Collection value over time, most valuable cards, biggest movers, breakdowns by set, rarity and condition, a binder view and per-card price charts.
- **Wishlist and trade lists.** Separate lists with their own totals, one-step moves into your collection, and a search for spare copies that keeps the cards your decks need.
- **CSV import and export.** Round-trips your own exports and reads Collectr, TCGplayer and Cardmarket files.
- **16 languages, offline-friendly, mobile-ready.** Japanese and other non-English cards are supported, including their own sets, and each language is counted separately. Responses are cached and reused offline, and all requests go through Obsidian's own network API.

## Screenshots

| Add cards by name, set or set code + number | Your collection is a plain Markdown table |
| :---: | :---: |
| <img src="docs/images/add-card.png" alt="The Add card window searching for Pikachu" width="400"> | <img src="docs/images/collection-table.png" alt="A collection table with card thumbnails, set, number, variant, condition and language" width="400"> |

## Quick start

1. In Obsidian, open **Settings → Community plugins → Browse**, search for **Pokemon Collection Manager**, then install and enable it (more options under [Installation](#installation)).
2. Create a note inside the `Pokemon` folder (the default collection folder — configurable).
3. Open the command palette and run **Pokemon Collection Manager: Add card**.
4. Type `DRI 062` (or a card name), pick the card, choose the variant and condition, and click **Add to note**.
5. Run **Create dashboard note** to see your collection's statistics and charts.

A collection table looks like this — readable without the plugin, and safe to edit by hand:

```markdown
<!-- pokemon-collection:start -->
| Card | Set | Number | Variant | Cond | Grade | Lang | Qty | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Pikachu](https://www.cardmarket.com/…)<!--k:sv10-003:reverse:NM--> | Destined Rivals | 003 | reverse | NM |  | EN | 2 | €4.00 |
<!-- pokemon-collection:end -->
```

The full walkthrough is in **[Getting started](docs/getting-started.md)**.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Getting started](docs/getting-started.md) | Installation, your first collection note and first card |
| [Adding cards](docs/adding-cards.md) | Search, set code + number, Cardmarket links, bulk add, manual cards, variants, condition and grade |
| [The collection table](docs/collection-table.md) | Table format, columns, editing by hand, sorting, thumbnails |
| [Prices](docs/prices.md) | Price sources, condition multipliers, graded cards, updates, stale prices, price history |
| [Dashboard](docs/dashboard.md) | The `pokemon-dashboard` block: statistics and charts |
| [Set completion](docs/set-completion.md) | The `pokemon-set` block: regular and master sets, missing cards, cost to complete |
| [Gallery and binder](docs/gallery.md) | The `pokemon-gallery` block: card grid and 3×3 binder pages |
| [Pokémon and illustrator collections](docs/collections.md) | The `pokemon-collect` block: every card of a Pokémon or an illustrator, owned and missing |
| [Decks](docs/decks.md) | The `pokemon-deck` block and the Decks view: which cards of a deck you own, built decks, missing cards, copying to TCG Live |
| [Wishlist and trade lists](docs/lists.md) | List types, moving cards, trade candidates |
| [CSV import and export](docs/csv.md) | Export format, supported apps, column mapping |
| [Commands](docs/commands.md) | Every command at a glance |
| [Settings](docs/settings.md) | Every setting and its default |
| [Data, network and privacy](docs/data-and-privacy.md) | Which files are stored and which services are contacted |
| [Troubleshooting and FAQ](docs/troubleshooting.md) | Common problems and answers |
| [Development](docs/development.md) | Building from source and the code architecture |
| [Changelog](CHANGELOG.md) | What changed in each version |

## Installation

### From Community plugins (recommended)

Pokemon Collection Manager is available in the official Obsidian Community plugins directory:

1. Open **Settings → Community plugins** and turn off *Restricted mode* if it is on.
2. Click **Browse** and search for **Pokemon Collection Manager**.
3. Click **Install**, then **Enable**.

Updates arrive through Obsidian's built-in plugin updater (**Settings → Community plugins → Check for updates**).

### Manually

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/Erni0k/PokeObsidian/releases/latest).
2. Copy them into `<your vault>/.obsidian/plugins/pokemon-collection/` (create the folder if needed).
3. Reload Obsidian and enable **Pokemon Collection Manager** in **Settings → Community plugins**.

### With BRAT (beta builds)

Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin, choose **Add beta plugin** and enter `Erni0k/PokeObsidian`.

## Network use and privacy

The plugin needs an internet connection to look up cards and prices. It contacts:

- **`api.tcgdex.net`** — card, set and price data;
- **`assets.tcgdex.net`** — card images and set symbols, when they are shown.

Cardmarket links are only opened when you click them. Nothing about your vault or your collection is sent anywhere, and there is no telemetry, no account and no ads. Details: [Data, network and privacy](docs/data-and-privacy.md).

## Support and contributing

Bug reports and feature requests are welcome in [GitHub Issues](https://github.com/Erni0k/PokeObsidian/issues). Please include your Obsidian version, platform and, if possible, the card or set involved. To build from source, see [Development](docs/development.md).

The plugin is free and always will be. If it helps you keep track of your cards, you can support its development on **[Ko-fi](https://ko-fi.com/erniok)** ☕

## License and disclaimer

Released under the [MIT License](LICENSE).

This is an unofficial fan project. It is not affiliated with, endorsed or sponsored by Nintendo, Creatures, GAME FREAK, The Pokémon Company, Cardmarket or TCGplayer. Pokémon and all related names are trademarks of their respective owners. Card data and images are provided by [TCGdex](https://tcgdex.dev/).
