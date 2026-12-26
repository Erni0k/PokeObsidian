# Ustawienia

[English](../settings.md) · **Polski**

Otwórz ustawienia Obsidiana i wybierz **Pokemon Collection Manager**.

## Ogólne

| Ustawienie | Domyślnie | Opis |
| --- | --- | --- |
| **Preferred language** | `EN` | Język danych z TCGdex: nazw kart, obrazków i nazw setów. W oknie wyszukiwania możesz zawsze wybrać inny. |
| **Price source** | Cardmarket (EUR) | *Cardmarket (EUR)* lub *TCGplayer (USD)*. Po zmianie uruchom **Update all collection prices**. → [Źródła cen](prices.md#źródła-cen) |
| **Stale price after (days)** | `7` | Starsze ceny są wyróżnione w tabelach, na dashboardzie i w galerii. |
| **Collection folder** | `Pokemon` | Folder, w którym dashboard, *Update all collection prices*, galerie folderu i eksport CSV szukają notatek kolekcji. Puste pole oznacza cały vault. Tu powstają też nowe notatki dashboardu, setów, kolekcji, talii i list oraz pliki eksportu. |
| **Where new cards go** | Open note | Notatka, do której trafiają nowe karty: otwarta albo wybrana w folderze kolekcji według rzadkości, setu, obu naraz lub własnej ścieżki. Karty, które już masz, przeniesie **Organize collection**. → [Do której notatki trafiają karty](adding-cards.md#do-której-notatki-trafiają-karty) |
| **Note path** | `{set}/{rarity}` | Widoczne przy *Custom path*. Ścieżka wewnątrz folderu kolekcji. `{set}` i `{rarity}` są uzupełniane dla każdej karty, a `/` tworzy folder. |

## Tabele

| Ustawienie | Domyślnie | Opis |
| --- | --- | --- |
| **Location column in table** | Wyłączone | Dodaje kolumnę Location do tabel (przy następnym zapisie tabeli) i pole Location do okien dodawania kart. Po wyłączeniu tabele, które mają miejsca, zachowują kolumnę. Najpierw zaktualizuj wtyczkę na wszystkich urządzeniach, bo wersje starsze niż 1.4.0 usuwają tę kolumnę. → [Miejsca kart](collection-table.md#miejsca-kart) |
| **Keep table sorted** | Wyłączone | Sortuje tabele automatycznie po dodaniu kart i aktualizacji cen. |
| **Auto-sort field** | Card name | Pole używane, gdy *Keep table sorted* jest włączone. |
| **Auto-sort direction** | Ascending | Rosnąco (A→Z, od najmniejszych) lub malejąco. |
| **Default quantity** | `1` | Liczba sztuk wpisana domyślnie przy dodawaniu karty. |

## Aktualizacje i pamięć podręczna

| Ustawienie | Domyślnie | Opis |
| --- | --- | --- |
| **Auto-update interval** | `0` | Uruchamia *Update all collection prices* co podaną liczbę minut, gdy Obsidian jest otwarty. `0` wyłącza. |
| **Cache duration (hours)** | `24` | Jak długo używane są zapisane odpowiedzi TCGdex, zanim zostaną pobrane ponownie. Aktualizacja cen zawsze pobiera nowe dane. |
| **Set list refresh (hours)** | `6` | Jak długo używana jest zapisana lista setów. Im krócej, tym szybciej pojawią się nowe sety. *Refresh Pokémon sets* odświeża ją od razu. |
| **Price history per card** | `100` | Najwyższa liczba zapisanych zmian ceny dla jednego wariantu karty. |

## Ceny według stanu

| Ustawienie | Domyślnie | Opis |
| --- | --- | --- |
| **LP — Lightly Played** | `0.85` | Liczba, przez którą mnożona jest cena rynkowa karty Near Mint. |
| **MP — Moderately Played** | `0.7` | |
| **HP — Heavily Played** | `0.5` | |
| **DMG — Damaged** | `0.3` | |

Near Mint to zawsze `1`. Karty z oceną nigdy nie są wyceniane automatycznie. → [Ceny według stanu](prices.md#ceny-według-stanu)

## Obrazki

| Ustawienie | Domyślnie | Opis |
| --- | --- | --- |
| **Enable image previews** | Wyłączone | Pokazuje obrazki kart w wynikach wyszukiwania i oknie wariantu. |
| **Image column in table** | Włączone | Dodaje do tabel kolumnę z miniaturami (przy następnym zapisie tabeli). |
| **Image size (px)** | `200` | Szerokość podglądu obrazków. Miniatury w tabelach mają najwyżej 80 px. |

## Konserwacja

| Przycisk | Opis |
| --- | --- |
| **Clear API cache** | Usuwa zapisane odpowiedzi TCGdex. Tabele, dane kart i historia cen zostają. |
