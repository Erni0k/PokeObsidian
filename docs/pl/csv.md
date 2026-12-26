# Import i eksport CSV

[English](../csv.md) · **Polski**

Wyeksportuj kolekcję do kopii zapasowej lub arkusza albo przenieś ją z innej aplikacji.

## Eksport

Uruchom **Export collection to CSV**. Jeśli bieżąca notatka ma tabelę kolekcji, możesz wyeksportować **wszystkie notatki z folderu kolekcji** albo **tylko tę jedną**.

Plik trafia do `Pokemon/Exports/pokemon-collection YYYY-MM-DD HHMMSS.csv`. Jest zapisany w UTF-8 ze znacznikiem BOM, więc Excel i inne arkusze poprawnie pokazują znaki specjalne.

| Kolumna | Zawartość |
| --- | --- |
| `id` | Id karty z TCGdex (`sv10-003`) lub `manual-…` dla kart ręcznych |
| `name`, `set`, `number` | Jak w tabeli |
| `setCode` | Kod setu (`DRI`), jeśli jest znany, a w innym razie id setu |
| `variant`, `condition`, `grade`, `lang`, `qty` | Jak w tabeli |
| `price` | Cena za sztukę, dwa miejsca po przecinku |
| `currency` | Waluta z kolumny `price` (`EUR`, `USD`) |
| `paid` | Zarezerwowana, na razie pusta |
| `note` | Ścieżka notatki, z której pochodzi wiersz |
| `location` | [Miejsce, w którym są karty](collection-table.md#miejsca-kart). Puste, jeśli go nie podano |

## Import

1. Skopiuj plik CSV do vaulta, do dowolnego folderu.
2. Opcjonalnie otwórz notatkę, do której chcesz zaimportować karty.
3. Uruchom **Import cards from CSV** i wybierz plik.

Okno importu prowadzi przez kolejne kroki:

1. **Format**: wykrywany po nagłówkach kolumn, możesz go zmienić.
2. **Column mapping**: przypisanie pól (nazwa karty, set, numer, wariant, liczba sztuk, cena, stan, ocena …) do kolumn. Znane formaty są przypisywane automatycznie, a dla innych plików wybierasz kolumny samodzielnie.
3. **Check cards**: wtyczka szuka każdego wiersza w TCGdex. Najpierw po id karty, potem po kodzie lub nazwie setu i numerze, a na końcu po nazwie i secie. Zobaczysz podsumowanie wierszy rozpoznanych, nierozpoznanych i pominiętych, z przyczyną przy każdym nieudanym.
4. **Unrecognised rows**: co zrobić z nierozpoznanymi wierszami. Możesz je pominąć (tylko raport) albo dodać jako [karty ręczne](adding-cards.md#karty-ręczne).
5. **Import into**: wybór notatki docelowej. Dla plików wyeksportowanych z tej wtyczki możesz włączyć **Restore original notes**. Każdy wiersz wróci wtedy do notatki z kolumny `note`, a brakujące notatki i foldery powstaną same.
6. **Import**: zapis wszystkich wierszy, jeden na notatkę. W istniejących wierszach z tą samą kartą, wariantem, stanem, oceną i językiem rośnie liczba sztuk, a miejsca z pliku są dopisywane do ich miejsc.

### Obsługiwane formaty

| Format | Uwagi |
| --- | --- |
| **Pokémon Collection export** | Własny eksport wtyczki, odtwarzany dokładnie: nazwy, warianty, stany, oceny, ceny, waluty i miejsca. Pliki ze starszych wersji, bez kolumny `location`, też działają. |
| **Collectr** | Nazwa produktu, set, numer, wariant, stan, ocena i firma oceniająca, liczba sztuk, cena rynkowa (USD). |
| **TCGplayer** | Nazwa produktu (numer jest odczytywany z nazw takich jak `Charizard ex - 199/165`), nazwa setu, wariant lub stan zapisany np. jako `Near Mint Reverse Holofoil`, liczba sztuk, cena rynkowa (USD). Wiersze z innych gier są pomijane. |
| **Cardmarket** | Angielska nazwa, set, numer karty, język jako liczba lub nazwa, stan (skala Cardmarket: MT/NM/EX/GD/LP/PL/PO), oznaczenia foil, reverse holo i 1st edition, liczba sztuk, cena (EUR). |
| **Other (map columns)** | Dowolny plik CSV z wierszem nagłówków, w którym kolumny przypisujesz ręcznie. Przecinek, średnik i tabulator są wykrywane automatycznie. |

### Ceny przy imporcie

- **Własne eksporty** zachowują ceny i waluty.
- **Wiersze z innych aplikacji** dostają cenę z wybranego źródła, zależnie od stanu. Karty z oceną nie dostają automatycznej ceny.
- **Karty ręczne** z nierozpoznanych wierszy zachowują cenę i walutę z pliku.

### Wskazówki

- Nazwy setów nie muszą być identyczne. Przedrostki i znaki przestankowe są pomijane (`SV10: Destined Rivals`, `Scarlet & Violet—Destined Rivals`).
- Jeśli wiele wierszy ma błąd *unknown set*, uruchom **Rebuild Pokémon set index** i sprawdź karty ponownie.
- Kolumnę z miejscem z dowolnego innego pliku możesz przypisać do **Location**.
- *Ambiguous* oznacza, że kilka kart ma tę samą nazwę, a w pliku nie ma setu ani numeru. Przypisz kolumnę z setem lub numerem albo dodaj te wiersze ręcznie.
