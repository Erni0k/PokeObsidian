# Commands

**English** · [Polski](pl/commands.md)

All commands are available from the command palette (`Ctrl/Cmd + P`) under **Pokemon Collection Manager**. None of them have a default hotkey; assign your own in **Settings → Hotkeys**.

## Adding cards

| Command | Description |
| --- | --- |
| **Add card** | Search TCGdex and add a card to the current note, or to the note chosen by [*Where new cards go*](adding-cards.md#which-note-cards-go-to). → [Adding cards](adding-cards.md#search) |
| **Add card from Cardmarket link** | Paste a Cardmarket URL; the search opens pre-filled. → [Cardmarket link](adding-cards.md#from-a-cardmarket-link) |
| **Add card manually** | Add a card TCGdex doesn't have. → [Manual cards](adding-cards.md#manual-cards) |
| **Bulk add cards from list** | Add many cards from `CODE NUMBER [xQTY] [variant] [condition] [grade] [language]` lines, e.g. `sv7 055 JA`. → [Bulk add](adding-cards.md#bulk-add) |

## Prices

| Command | Description |
| --- | --- |
| **Update selected card price** | Re-price the table row under the cursor *(Editing view)*. |
| **Update current note prices** | Re-price every row in the current note *(Editing view)*. |
| **Update all collection prices** | Re-price every note in the collection folder and record a value snapshot. → [Prices](prices.md#updating-prices) |

## Tables

| Command | Description |
| --- | --- |
| **Sort collection table** | Sort the current note's table by a field and direction *(Editing view)*. → [Sorting](collection-table.md#sorting) |
| **Set location** | Set where you keep the card under the cursor, or all cards in the current note *(Editing view)*. → [Locations](collection-table.md#locations) |
| **Organize collection** | Move the cards in your collection notes into the notes chosen by *Where new cards go*, after a preview. → [Organizing cards](adding-cards.md#organizing-cards-you-already-have) |

## Views

| Command | Description |
| --- | --- |
| **Create dashboard note** | Create or open the dashboard note. → [Dashboard](dashboard.md) |
| **Open decks** | Open the Decks view: every deck, with an editor. Also in the ribbon. → [Decks view](decks.md#the-decks-view) |
| **Create deck** | Create a note for a deck, with a pasted deck list if you have one. → [Decks](decks.md) |
| **Show set completion** | Create or open a note tracking a set. → [Set completion](set-completion.md) |
| **Show Pokémon or illustrator collection** | Create or open a note with every card of a Pokémon or an illustrator. → [Collections](collections.md) |

## Lists

| Command | Description |
| --- | --- |
| **Create wishlist / trade note** | Create a list note with the right frontmatter. → [Lists](lists.md) |
| **Move card to collection** | Move the wishlist row under the cursor into a collection note *(Editing view, wishlist notes)*. |
| **Find trade candidates** | List cards owned more than once and write the copies your decks don't need to a trade note. → [Trade candidates](lists.md#finding-trade-candidates) |

## Import and export

| Command | Description |
| --- | --- |
| **Export collection to CSV** | Export all notes or the current note. → [CSV](csv.md#export) |
| **Import cards from CSV** | Import a CSV file from your vault. → [CSV](csv.md#import) |

## Sets

| Command | Description |
| --- | --- |
| **Refresh Pokémon sets** | Download the latest set list now and report newly released sets. New sets are indexed immediately so their codes work. |
| **Rebuild Pokémon set index** | Download every set's details once, so all set codes (including localized ones) resolve instantly and offline. Takes a minute or two; progress is shown. |

The set list also refreshes by itself according to the *Set list refresh* setting, and newly released sets are announced when they appear.
