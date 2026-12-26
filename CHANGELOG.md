# Changelog

All notable changes to Pokemon Collection Manager. Versions follow [semantic versioning](https://semver.org/); each version is a [GitHub release](https://github.com/Erni0k/PokemonCollectionManager/releases).

## [1.4.2] — 2026-12-26

### Fixed
- Set codes that start with a number work: `30C 138` finds Lycanroc from 30th Celebration in the search, bulk add and Cardmarket links.
- 30th Celebration and its Classic Collection share the code `30C`. A number is now looked up in both, and the search shows which set each card is from. When the picked set doesn't have the number but the other one does, the search shows that card.
- Bulk add says so when a code and number fit two cards. `30th-c 28` picks the one from the Classic Collection.
- Bulk add reads a quantity or grade after a code without a space, such as `DRI062 x2` or `DRI062 PSA10`.
- Classic Collection cards are no longer treated as cards of the main set.

## [1.4.1] — 2026-12-25

### Changed
- Old prices in tables have a solid underline instead of a dotted one, which not every device can draw.

### Fixed
- Warnings from the Obsidian plugin review. Nothing else changes in how the plugin works.

## [1.4.0] — 2026-12-24

### Added
- **Location column.** Write down where you keep your cards, e.g. `Binder 2, p. 5`. Turn on **Location column in table** in the settings to get the column in your tables and a **Location** field, with suggestions from places you already use, in the windows that add cards. The location describes a row and doesn't split it: the same cards stay one row, and when rows are merged the places of both are kept. If you use several devices, update the plugin on all of them first, because older versions delete the column. → [Locations](docs/collection-table.md#locations)
- **Set location** command, for the card under the cursor or for all cards in the note. For a whole note you can fill in only the cards without a location or replace them all.
- Tables can be sorted by location, in natural order (`p. 9` before `p. 10`).
- Decks and **Find trade candidates** show where you keep the cards you own.
- CSV exports have a `location` column, and the import reads it. Older files work as before.
- **Pokémon and illustrator collections.** The `pokemon-collect` block shows every card of one Pokémon or one illustrator across all sets, with the cards you own and the ones you are missing. It counts each card once or every variant of it, like the set completion block, and can show all, missing or owned cards. Missing cards can be added to a wishlist, and their prices and the cost to complete are looked up when you click **Load prices**. → [Collections](docs/collections.md)
- **Show Pokémon or illustrator collection** command. Suggests names as you type and creates a note in the `Collections` folder of your collection folder.

### Fixed
- Clicking a card image on the dashboard or in a gallery no longer also opens the image viewer of Obsidian.

## [1.3.0] — 2026-12-24

### Added
- **Decks.** The `pokemon-deck` block takes a deck list from Pokémon TCG Live or PokemonCard.io and shows which cards you own, which versions you own, how many are missing and what the cheapest versions cost. Every version that works the same in play counts, so a reprint from another set fills the slot. Versions that may differ are marked *To check* and not counted. The block also warns about lists that don't have 60 cards or have more than 4 copies of a card. → [Decks](docs/decks.md)
- **Create deck** command. Creates a note for a deck, with a pasted list if you have one, in the `Decks` folder of your collection folder.
- **Decks view**, opened from the ribbon or with **Open decks**. Lists every deck in your collection folder with owned and missing cards and their cost. You can create decks, search for cards to add, and change or remove cards; changes are written to the deck's note and leave the rest of it alone. → [The Decks view](docs/decks.md#the-decks-view)
- **Built decks.** Mark a deck as built, in the view or with `pokemon-deck-built: true` in the note's properties, and its cards are reserved: other decks don't count them, and a deck that is short of a card shows which deck has it. → [Built decks](docs/decks.md#built-decks)
- **Add missing to wishlist** adds the cheapest version of each card a deck is missing to a wishlist. Running it again doesn't add them twice.
- **Copy for TCG Live** copies a deck in the format of Pokémon TCG Live, from the `pokemon-deck` block and the Decks view, even if the list came from PokemonCard.io. Cards the format has no code for are named in a message. → [Copying a deck to TCG Live](docs/decks.md#copying-a-deck-to-tcg-live)

### Changed
- **Find trade candidates** keeps the cards your decks need, in any version that works the same, and shows how many copies stay and for which decks. You can keep cards for all decks (the default) or only for built ones. Cards that decks need in full are taken off the trade note. Without decks nothing changes. → [Cards your decks need](docs/lists.md#cards-your-decks-need)

### Fixed
- **Find trade candidates** no longer writes to a note named *Trade* that isn't a trade note.

## [1.2.0] — 2026-12-24

### Added
- **Where new cards go** setting. New cards can be added to the note you have open (the default, as before) or sorted into notes by rarity, by set, by set and rarity, or by your own path such as `{set}/{rarity}`. Missing folders and notes are created in the collection folder, and bulk add splits a list over several notes. → [Which note cards go to](docs/adding-cards.md#which-note-cards-go-to)
- **Organize collection** command. Moves the cards you already have into the notes *Where new cards go* picks for them. You see how many cards go from which note to which, and nothing changes until you confirm. Wishlists and trade lists are left alone. → [Organizing cards you already have](docs/adding-cards.md#organizing-cards-you-already-have)

### Changed
- The message shown after adding cards names the note they were added to, and appears once the note is written. Bulk add shows it too.
- Bulk add keeps the lines in the box when their cards could not be added to a note.

### Fixed
- Copies of a card in different languages are no longer merged into one row when you add, import or move cards. **Find trade candidates**, set completion, the gallery and the dashboard also count each language on its own, and the last two name the language when it isn't your preferred one (in the gallery, the block's `lang`).
- **Move card to collection** takes only the copies it moves off the wishlist, not other rows of the same card.
- German, French, Italian, Spanish and Portuguese cards get the same variant names as English ones (`reverse`, not `reverse-standard`), and their reverse holos no longer get the price of the normal card. Rows with the old names keep working and are renamed the next time the plugin writes the table. Run **Update all collection prices** to correct the prices; *Biggest movers* on the dashboard may show the correction once as a price change. Set completion and full-set galleries that used the old names load their set again when you next open them.
- Rows typed into the table by hand, for cards the plugin has no TCGdex id for, no longer lose their quantity and other details when the plugin rewrites the table.
- Renaming the **Card** or **Qty** column of a table no longer makes the plugin delete its cards or set their quantities to 0. The plugin leaves the note as it is and tells you which columns the table needs.
- Adding or moving cards while **Update all collection prices** is running no longer gives a wrong value in the *Collection value over time* chart.
- **Find trade candidates** no longer counts spare copies twice when the trade note has several rows of the same card, and writes prices in the right currency.
- The **Add card** window no longer counts a card as added when it could not be written to the note.
- **Update current note prices** and **Update selected card price** no longer undo changes made to the note while the prices were loading.

## [1.1.2] — 2026-11-25

### Added
- **Update prices** button on the dashboard and in the gallery. The existing **Refresh** buttons only redraw the view with the prices already in your notes; the new button fetches current prices first (the whole collection on the dashboard and in folder galleries, just the note's cards in a note gallery).

### Fixed
- Clicking a price update twice no longer starts two updates at the same time.
- The set block's **Refresh prices** tooltip now explains that it only refreshes the missing-cards list, not your table prices.

## [1.1.1] — 2026-11-25

### Added
- **Language per line in bulk add.** End a line with a language code to look the card up in that language, e.g. `sv7 055 JA`. English and Japanese (or any other language) cards can be mixed in one list. → [Bulk add](docs/adding-cards.md#bulk-add)
- **Helpful "unknown set" messages in bulk add.** When a set code doesn't exist in the line's language, the message names the languages that have it (*it exists in JA (ステラミラクル): add JA to the line*) and suggests the zero-padded English id (`sv7` → `sv07`).
- Ko-fi funding link in the plugin manifest.

## [1.1.0] — 2026-11-25

### Added
- **Set code + number lookup** — type `DRI 062` (or `sv10-062`, or a localized code like `RVD`) to jump straight to a card. A per-language set index recognises codes offline and announces newly released sets.
- **Set autocomplete** in the search window, following the selected language.
- **Accurate variants** — only the printings a card really has (Holo, Reverse Holo, 1st Edition, Shadowless, stamped, jumbo …), each priced separately.
- **Continuous add mode** — the search window stays open after each card.
- **Bulk add** from a list: `CODE NUMBER [xQTY] [variant] [condition] [grade]`.
- **Condition and grading** — NM/LP/MP/HP/DMG with adjustable price multipliers; graded cards (PSA, CGC, BGS …) keep a manual price.
- **TCGplayer (USD)** as a second price source, with per-row currencies (EUR and USD are never added together) and stale-price highlighting.
- **Per-card price history**, *Biggest movers* on the dashboard and the `pokemon-card` price chart block.
- **Set completion** — the `pokemon-set` block with regular and master set progress, missing cards and the cost to complete.
- **Gallery and binder view** — the `pokemon-gallery` block, including a full-set binder with missing slots.
- **Wishlist and trade lists** (`pokemon-list` frontmatter), *Move card to collection* and *Find trade candidates*.
- **CSV export and import**, supporting the plugin's own exports, Collectr, TCGplayer and Cardmarket.
- Full documentation in [`docs/`](docs/README.md).
- Automated releases with GitHub Actions, including a build provenance attestation.

### Changed
- Cardmarket links are always built from English card and set data, with a search link for cards that only exist in other languages.
- The settings tab uses Obsidian's section headings.
- Notes are written with `Vault.process`, so price updates no longer overwrite edits made while prices were loading.

### Fixed
- Table parsing on iOS older than 16.4 (an unsupported regular expression broke the plugin there).
- Prices written with thousands separators (`$1,234.56`) are read correctly.
- Cardmarket links with promo codes (`Pikachu-BOO23PAL-062`) are parsed correctly.
- Holo prices for holo-only cards.
- The plugin folder is derived from the vault's configuration folder instead of assuming `.obsidian`.

## [1.0.0] — 2026-08-18

First release: card search via TCGdex, collection tables in Markdown, variant selection, Cardmarket prices, sorting, the `pokemon-dashboard` block, adding cards from a Cardmarket link and manual cards.

[1.1.2]: https://github.com/Erni0k/PokemonCollectionManager/releases/tag/1.1.2
[1.1.1]: https://github.com/Erni0k/PokemonCollectionManager/releases/tag/1.1.1
[1.1.0]: https://github.com/Erni0k/PokemonCollectionManager/releases/tag/1.1.0
[1.0.0]: https://github.com/Erni0k/PokemonCollectionManager/releases/tag/1.0.0
