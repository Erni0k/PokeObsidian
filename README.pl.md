<div align="center">

<img src="docs/images/logo.svg" alt="Logo: czerwono-biały segregator na karty" width="112">

# Pokemon Collection Manager

**Twoja kolekcja kart Pokémon w zwykłych notatkach Obsidiana**

[![Najnowsze wydanie](https://img.shields.io/github/v/release/Erni0k/PokemonCollectionManager?sort=semver&label=release)](https://github.com/Erni0k/PokemonCollectionManager/releases) ![Obsidian 1.5.0+](https://img.shields.io/badge/Obsidian-1.5.0%2B-7c3aed) ![Komputer i telefon](https://img.shields.io/badge/platform-desktop%20%7C%20mobile-lightgrey) [![Licencja: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Wsparcie na Ko-fi](https://img.shields.io/badge/Ko--fi-support-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/erniok)

[English](README.md) · **Polski**

[Szybki start](#szybki-start) · [Dokumentacja](#dokumentacja) · [Instalacja](#instalacja) · [Lista zmian](CHANGELOG.md)

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp"><img src="docs/images/hero-light.webp" alt="Dashboard, strona segregatora z setem 151 i wyszarzonymi brakującymi kartami oraz lista kart w talii" width="860"></picture>

</div>

Zapisuj swoje karty w zwykłych notatkach. Wtyczka znajdzie kartę, jej warianty i cenę rynkową, a potem pokaże, ile warta jest kolekcja, których kart brakuje i które talie możesz złożyć.

Dane kart, obrazki i ceny pochodzą z darmowego [API TCGdex](https://tcgdex.dev/). Nie potrzebujesz konta ani klucza API.

Interfejs wtyczki jest po angielsku. Polska dokumentacja używa nazw poleceń i przycisków w takiej postaci, w jakiej widać je na ekranie.

## Co potrafi

<table>
<tr>
<td width="50%" valign="top">

**Kolekcja to tabela w notatce**

Możesz ją edytować ręcznie, synchronizować i wersjonować. Kartę dodasz po nazwie, po kodzie setu i numerze (`DRI 062`) albo wklejając całą listę.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/table-dark.webp"><img src="docs/images/table-light.webp" alt="Tabela kolekcji w notatce z obrazkami kart, setem, numerem, stanem, ceną i miejscem" width="400"></picture>

</td>
<td width="50%" valign="top">

**Zobacz, ile jest warta**

Ceny z Cardmarket lub TCGplayer dla każdego wariantu i stanu, wartość w czasie i największe zmiany cen.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.webp"><img src="docs/images/dashboard-light.webp" alt="Dashboard z podsumowaniem, wartością w czasie i najcenniejszymi kartami" width="400"></picture>

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Sprawdź, które talie złożysz**

Wklej listę z Pokémon TCG Live. Przedruki z innych setów też się liczą, a przy brakujących kartach widać najniższą cenę.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/deck-dark.webp"><img src="docs/images/deck-light.webp" alt="Talia, w której masz 49 z 60 kart, i koszt brakujących" width="400"></picture>

</td>
<td width="50%" valign="top">

**Zbieraj set, Pokémona lub ilustratora**

Wszystkie karty w jednym miejscu, posiadane i brakujące, z postępem i przyciskiem dodawania do wishlisty.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/collection-dark.webp"><img src="docs/images/collection-light.webp" alt="Wszystkie karty Dragapulta według setów, z wyszarzonymi brakującymi" width="400"></picture>

</td>
</tr>
</table>

**A także**

- **Notatki, które wypełniają się same.** Nowe karty mogą trafiać do notatek według rzadkości, setu lub własnej ścieżki, a **Organize collection** zrobi to samo z kartami, które już masz.
- **Prawdziwe warianty.** Karty normal, reverse holo, holo, 1st Edition, ze stemplem i jumbo są liczone osobno. Karty z oceną (PSA, CGC, BGS …) zachowują Twoją cenę.
- **Miejsca kart.** Opcjonalna kolumna z miejscem każdej karty, np. `Binder 2, p. 5`. Widać je też w taliach i przy wymianie.
- **Wishlista i listy wymiany.** Znajdziesz dublety na wymianę bez oddawania kart potrzebnych w taliach.
- **Import i eksport CSV.** Czyta pliki z Collectr, TCGplayer i Cardmarket.
- **16 języków kart.** Obsługuje karty japońskie i inne z własnymi setami, a każdy język liczy osobno.
- **Działa bez internetu** na danych kart, które są już wczytane.

## Szybki start

1. [Zainstaluj](#instalacja) i włącz wtyczkę.
2. Utwórz notatkę w folderze `Pokemon`.
3. Otwórz paletę poleceń i uruchom **Add card**.
4. Wpisz `DRI 062` lub nazwę karty, wybierz kartę i wariant, a potem kliknij **Add to note**.
5. Uruchom **Create dashboard note**, aby zobaczyć statystyki kolekcji.

Tabela jest czytelna także bez wtyczki:

```markdown
<!-- pokemon-collection:start -->
| Card | Set | Number | Variant | Cond | Grade | Lang | Qty | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Pikachu](https://www.cardmarket.com/…)<!--k:sv10-003:reverse:NM--> | Destined Rivals | 003 | reverse | NM |  | EN | 2 | €4.00 |
<!-- pokemon-collection:end -->
```

Resztę pokażą [Pierwsze kroki](docs/pl/getting-started.md).

## Dokumentacja

**Kolekcja**

- [Pierwsze kroki](docs/pl/getting-started.md): pierwsza notatka i pierwsza karta
- [Dodawanie kart](docs/pl/adding-cards.md): wyszukiwanie, kody setów, linki z Cardmarket, listy, karty ręczne
- [Tabela kolekcji](docs/pl/collection-table.md): kolumny, ręczna edycja, sortowanie, miejsca kart
- [Ceny](docs/pl/prices.md): źródła cen, stany, karty z oceną, historia cen
- [Wishlista i listy wymiany](docs/pl/lists.md): rodzaje list, przenoszenie kart, dublety
- [Import i eksport CSV](docs/pl/csv.md): obsługiwane aplikacje i przypisywanie kolumn

**Bloki i widoki**

- [Dashboard](docs/pl/dashboard.md): `pokemon-dashboard`
- [Ukończenie setu](docs/pl/set-completion.md): `pokemon-set`
- [Galeria i segregator](docs/pl/gallery.md): `pokemon-gallery`
- [Kolekcje Pokémonów i ilustratorów](docs/pl/collections.md): `pokemon-collect`
- [Talie](docs/pl/decks.md): `pokemon-deck` i widok Decks

**Informacje**

- [Polecenia](docs/pl/commands.md) i [ustawienia](docs/pl/settings.md)
- [Rozwiązywanie problemów i pytania](docs/pl/troubleshooting.md)
- [Dane, sieć i prywatność](docs/pl/data-and-privacy.md)
- [Dla programistów](docs/development.md): budowanie ze źródeł (po angielsku)

## Instalacja

### Z katalogu wtyczek (zalecane)

Pokemon Collection Manager jest w oficjalnym katalogu wtyczek Obsidiana. Angielskie nazwy menu są podane w nawiasach.

1. Otwórz **Ustawienia → Wtyczki społeczności** (*Settings → Community plugins*) i wyłącz tryb ograniczony (*Restricted mode*), jeśli jest włączony.
2. Kliknij **Przeglądaj** (*Browse*) i wyszukaj **Pokemon Collection Manager**.
3. Kliknij **Zainstaluj** (*Install*), a potem **Włącz** (*Enable*).

Nowe wersje zainstalujesz w tym samym miejscu przyciskiem **Sprawdź aktualizacje** (*Check for updates*).

### Ręcznie

1. Pobierz `main.js`, `manifest.json` i `styles.css` z [najnowszego wydania](https://github.com/Erni0k/PokemonCollectionManager/releases/latest).
2. Skopiuj je do `<twój vault>/.obsidian/plugins/pokemon-collection/`. Jeśli folderu nie ma, utwórz go.
3. Uruchom Obsidiana ponownie i włącz **Pokemon Collection Manager** na liście wtyczek.

### Przez BRAT (wersje beta)

Zainstaluj wtyczkę [BRAT](https://github.com/TfTHacker/obsidian42-brat), wybierz **Add beta plugin** i wpisz `Erni0k/PokemonCollectionManager`.

## Sieć i prywatność

Wtyczka potrzebuje internetu do wyszukiwania kart i cen. Łączy się z:

- **`api.tcgdex.net`**: dane kart, setów i cen;
- **`assets.tcgdex.net`**: obrazki kart i symbole setów, gdy są wyświetlane.

Linki do Cardmarket otwierają się tylko po kliknięciu. Nic o Twoim vaulcie ani kolekcji nie jest nigdzie wysyłane. Nie ma telemetrii, konta ani reklam. Szczegóły: [Dane, sieć i prywatność](docs/pl/data-and-privacy.md).

## Wsparcie i współpraca

Błędy i pomysły zgłaszaj w [GitHub Issues](https://github.com/Erni0k/PokemonCollectionManager/issues). Podaj wersję Obsidiana, system i, jeśli to możliwe, kartę lub set, których dotyczy sprawa. Budowanie ze źródeł opisuje strona [Development](docs/development.md).

Wtyczka jest i zawsze będzie darmowa. Jeśli pomaga Ci w prowadzeniu kolekcji, możesz wesprzeć jej rozwój na **[Ko-fi](https://ko-fi.com/erniok)** ☕

## Licencja i zastrzeżenia

Projekt jest udostępniony na [licencji MIT](LICENSE).

To nieoficjalny projekt fanowski. Nie jest powiązany z firmami Nintendo, Creatures, GAME FREAK, The Pokémon Company, Cardmarket ani TCGplayer, a firmy te go nie popierają ani nie sponsorują. Pokémon i wszystkie powiązane nazwy są znakami towarowymi ich właścicieli. Dane i obrazki kart udostępnia [TCGdex](https://tcgdex.dev/).
