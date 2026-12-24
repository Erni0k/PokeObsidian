# Development

## Requirements

- Node.js 18 or newer
- npm

## Build

```bash
npm install
npm run dev     # watch mode: rebuilds main.js on every change
npm run build   # type-check (tsc) + production bundle (esbuild)
```

To try a build, copy (or symlink) `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/pokemon-collection/` and reload Obsidian. A separate test vault is recommended.

## Linting

```bash
npm run lint
```

This runs [`eslint-plugin-obsidianmd`](https://github.com/obsidianmd/eslint-plugin), the same rule set the Obsidian community directory uses for its automated review. Run it before every release.

## Releasing

Releases are built and published by GitHub Actions (`.github/workflows/release.yml`) when a version tag is pushed.

1. Set the new version in `manifest.json` and `package.json`, and add it to `versions.json` (mapped to the `minAppVersion` it needs). `npm version patch|minor|major --no-git-tag-version` does this for you.
2. Commit and push.
3. Tag the commit with the version **exactly**, without a `v` prefix, and push the tag:

   ```bash
   git tag -a 1.1.0 -m "1.1.0"
   git push origin 1.1.0
   ```

The workflow checks that the tag matches `manifest.json`, lints, builds, generates a build provenance attestation and publishes a GitHub release with `main.js`, `manifest.json` and `styles.css`. Every new release is then reviewed automatically by the Obsidian community directory.

## Architecture

```
src/
  main.ts                     Plugin entry: services, commands, code blocks, settings tab
  types.ts                    Data models and TCGdex response shapes
  settings.ts                 Settings and the settings tab
  commands.ts                 Command registration and implementations
  cardLayout.ts               "Where new cards go": layouts and the note a card belongs in
  cardmarket.ts               Cardmarket URL building, slugging and link parsing
  completion.ts               Counts owned and missing cards and printings
  condition.ts                Conditions, grades and their parsing
  currency.ts                 Currency symbols, money parsing and formatting, "updated X ago"
  csv.ts                      CSV reader/writer (RFC 4180, delimiter detection)
  deck.ts                     Counts owned, reserved and missing cards of decks, deck rules
  deckList.ts                 Reads and edits deck lists from TCG Live and PokemonCard.io
  deckNote.ts                 Finds and edits the deck blocks of a note, "built" property
  errors.ts                   Text of a thrown error
  gameText.ts                 Whether two cards work the same in play
  language.ts                 Language names and labels
  location.ts                 Cleans, merges, sorts and suggests card locations
  notes.ts                    Safe note names, note properties, creating notes and folders
  parallel.ts                 Runs a limited number of requests at once
  priceHistory.ts             Price change calculations
  rarity.ts                   Groups rarity spellings and translations
  rows.ts                     Which rows are the same card, taking rows out of a table
  setAndNumber.ts             Reads "DRI 062" in a search
  subject.ts                  Names of Pokémon and illustrators, tiles of their collections
  trade.ts                    Spare copies that no deck needs
  variantNames.ts             English names for TCGdex's translated variants
  variants.ts                 Variant options, defaults and matching
  parser/
    MarkdownParser.ts         Reads, writes and sorts the collection table
  services/
    ApiService.ts             TCGdex REST and GraphQL client over requestUrl, with caching
    CacheService.ts           cache.json, meta.json, price-history.json
    PriceService.ts           Price sources (Cardmarket, TCGplayer) and condition pricing
    CollectionService.ts      Folder scan, list types, aggregation and statistics
    SetIndexService.ts        Per-language set index (names, codes), new-set detection
    SetCompletionService.ts   Set snapshots and completion calculation
    SubjectService.ts         Every card of a Pokémon or an illustrator, suggestions, collection notes
    PriceLookup.ts            Looks up prices card by card, for the pokemon-collect block
    CsvImportService.ts       CSV formats, column mapping and row resolution
    NoteWriter.ts             Queued note writes, through the open editor or on disk
    buildEntry.ts             Shared "card → table row" logic
    setLocation.ts            Writes a location to one or all cards of a note
    CollectionOrganizer.ts    "Organize collection": plans and carries out the moves
    CardEquivalenceService.ts Every version of a card that works the same in play
    DeckService.ts            Looks up and prices the cards of a deck list, creates deck notes
    DeckLibrary.ts            Every deck in the collection folder, counted together
    DeckEditor.ts             Card search and changes of deck notes, missing cards to a wishlist
    deckExport.ts             Decks and cards in the format of TCG Live
  ui/
    CardSearchModal.ts        Search step of "Add card"
    VariantSelectorModal.ts   Variant, condition, grade, quantity and price step
    AddByLinkModal.ts         Cardmarket link entry
    ManualAddModal.ts         Manual card entry
    BulkAddModal.ts           Bulk add
    addedMessage.ts           "Added … to …" message
    SetSuggest.ts             Set autocomplete
    locationField.ts          Location field with suggestions
    SetLocationModal.ts       "Set location" dialog
    SortModal.ts              Sort field and direction picker
    tableSort.ts              Clickable headers and price tooltips in Reading view
    DashboardBlock.ts         pokemon-dashboard block
    DashboardRenderer.ts      Dashboard statistics and charts
    SetCompletionBlock.ts     pokemon-set block
    SetCompletionModal.ts     "Show set completion" dialog
    GalleryBlock.ts           pokemon-gallery block
    CollectBlock.ts           pokemon-collect block
    CollectModal.ts           "Show Pokémon or illustrator collection" dialog
    completionControls.ts     Progress bars and toggles of the set and collection blocks
    cardTile.ts               Image and caption of a card tile
    drawInBatches.ts          Draws a long list bit by bit
    NoteChanges.ts            Tells a block that a note with cards changed
    addToWishlist.ts          "Add to wishlist"
    DeckBlock.ts              pokemon-deck block
    deckRenderer.ts           Draws a deck, for the block and the Decks view
    DecksView.ts              Decks view: the list or the editor
    DeckListPane.ts           Decks view: every deck
    DeckEditorPane.ts         Decks view: editor of one deck
    DeckCardSearch.ts         Card search of the deck editor
    Drawing.ts                Draws something that loads, with "Retry" when it fails
    DeckDrawing.ts            Redraws decks when they or your cards change
    deckControls.ts           "Built" checkbox, "Copy for TCG Live", "Add missing to wishlist"
    CreateDeckModal.ts        "Create deck" dialog
    CardHistory.ts            pokemon-card block and price history modal
    ListModals.ts             List note and note picker dialogs
    TradeCandidatesModal.ts   "Find trade candidates" dialog
    listNotes.ts              Creates and picks wishlist and trade notes
    CsvModals.ts              Export scope and import dialogs
    OrganizeModal.ts          "Organize collection" preview and result
    charts.ts                 Chart.js wrappers
```

### Design principles

- **Markdown is the source of truth.** Collection data lives only in note tables. The parser is header-driven, so tables with or without optional columns (and older formats) are read correctly, and only the marked section of a note is ever rewritten.
- **JSON files are caches.** Metadata, API responses, the set index and set snapshots can all be rebuilt; only price history accumulates over time.
- **Stable identity.** A row's key is `id:variant:condition[:grade]`, stored in a hidden comment. Rows are matched by key and language (`rowIdentity` in `rows.ts`), since a card can have the same id in several languages. Metadata and price history are keyed per printing (`id:variant`).
- **Offline-first networking.** All requests go through Obsidian's `requestUrl` (no CORS issues, works on mobile), are cached with a TTL and fall back to stale data when offline.
- **No mixed currencies.** Every price carries its currency; totals only ever add up prices in the active currency.
