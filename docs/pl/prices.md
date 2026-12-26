# Ceny

[English](../prices.md) · **Polski**

Ceny pochodzą z danych rynkowych, które TCGdex publikuje dla każdej karty. Wtyczka nigdy nie pobiera ich bezpośrednio ze stron Cardmarket ani TCGplayer.

## Źródła cen

Źródło wybierasz w ustawieniach, w polu **Price source**:

| Źródło | Waluta | Używana cena (pierwsza dostępna) |
| --- | --- | --- |
| **Cardmarket** (domyślnie) | EUR | trend → średnia z 30 dni → średnia → najniższa |
| **TCGplayer** | USD | cena rynkowa → cena środkowa → najniższa |

Ceny są sprawdzane **osobno dla każdego wariantu**:

- **Cardmarket** podaje cenę wersji foliowej w osobnych polach „holo”. Z nich pochodzą ceny reverse holo. Karta holo, która jest osobnym produktem (np. Charizard z Base Set, wydany tylko jako holo), ma cenę ze zwykłych pól.
- **TCGplayer** ma osobny wpis dla każdego wariantu (Normal, Reverse Holofoil, Holofoil, 1st Edition, Unlimited). Karta 1st Edition dostaje cenę tylko z wpisu 1st Edition. Jeśli TCGplayer nie wycenia wariantu (np. Shadowless), karta zostaje bez ceny, zamiast dostać cenę innego wariantu.

### Zmiana źródła

Waluta zależy od źródła. Po zmianie uruchom **Update all collection prices**, aby przeliczyć tabele. Do tego czasu karty z ceną w starej walucie są liczone, ale **nigdy nie są dodawane** do sum w nowej, a dashboard pokazuje ostrzeżenie. Karty z oceną i karty ręczne zachowują wpisane ceny, więc w razie potrzeby wpisz je ponownie w nowej walucie.

## Ceny według stanu

Cena rynkowa dotyczy stanu Near Mint (NM). Karty bez oceny w innym stanie kosztują **cena rynkowa × mnożnik stanu**:

| Stan | Domyślny mnożnik |
| --- | --- |
| NM (Near Mint) | 1.00 |
| LP (Lightly Played) | 0.85 |
| MP (Moderately Played) | 0.70 |
| HP (Heavily Played) | 0.50 |
| DMG (Damaged) | 0.30 |

Mnożniki zmienisz w ustawieniach, w części **Condition pricing**.

## Karty z oceną

Karty z oceną (`PSA 10`, `CGC 9.5` …) **nigdy nie są wyceniane automatycznie**, bo wartość slaba bardzo zależy od oceny. Wpisz ich cenę ręcznie, a aktualizacje cen jej nie zmienią.

## Aktualizacja cen

| Polecenie | Co aktualizuje |
| --- | --- |
| **Update selected card price** | Wiersz tabeli pod kursorem |
| **Update current note prices** | Wszystkie wiersze w bieżącej notatce |
| **Update all collection prices** | Wszystkie notatki z folderu kolekcji; zapisuje też wartość kolekcji do wykresu |

Przyciski **Update prices** na [dashboardzie](dashboard.md#przyciski) i w [galerii](gallery.md#podstawy) robią to samo bez palety poleceń. Przyciski **Refresh** tylko rysują widok od nowa z cen zapisanych już w notatkach. **Refresh prices** w bloku setu odświeża ceny na liście brakujących kart tego setu, a nie w Twoich tabelach.

Cena każdego wariantu jest pobierana raz na uruchomienie, nawet gdy występuje w wielu wierszach lub notatkach. Drugie uruchomienie w trakcie pierwszego jest ignorowane. Ceny aktualizują się też na wishlistach i listach wymiany, ale do zapisywanej wartości liczą się tylko notatki *kolekcji*.

Aby **Update all collection prices** uruchamiało się samo, gdy Obsidian jest otwarty, wpisz liczbę minut w ustawieniu **Auto-update interval** (`0` wyłącza).

## Nieaktualne ceny

Cena starsza, niż pozwala **Stale price after (days)** (domyślnie 7 dni), jest wyróżniona w tabelach, na dashboardzie i w galerii. Najedź na cenę, aby zobaczyć dokładną datę aktualizacji.

## Historia cen

Gdy cena karty **się zmienia**, wtyczka zapisuje punkt dla tego wariantu. Przechowuje ich tyle, ile podaje *Price history per card* (domyślnie 100). Historia jest osobna dla każdej waluty, więc ceny w EUR i USD nigdy nie mieszają się na jednym wykresie.

Z historii cen korzystają:

- **Biggest movers** na [dashboardzie](dashboard.md): największe wzrosty i spadki od ostatniej aktualizacji lub w ciągu 30 dni.
- **Wykresy cen kart**: kliknij kartę w *Most valuable cards* na dashboardzie albo obrazek posiadanej karty w [kolekcji Pokémona lub ilustratora](collections.md). Wykres możesz też wstawić do dowolnej notatki:

  ````markdown
  ```pokemon-card
  sv10-003:reverse
  ```
  ````

  Wpisz `id karty:wariant`. Samo id karty (`sv10-003`) pokazuje pierwszy wariant z zapisaną historią. Działa też pełny klucz wiersza (`sv10-003:reverse:LP`). Wykres pokazuje zmianę od poprzedniej ceny i w ciągu ostatnich 30 dni.

Historia zaczyna się od pierwszej aktualizacji cen. Aby ją budować, regularnie uruchamiaj **Update all collection prices**.

## Dokładność

Ceny to szacunki rynkowe z TCGdex, aktualizowane co jakiś czas. Mogą być opóźnione względem serwisów sprzedaży i nie są ofertą kupna ani sprzedaży. Przed transakcją zawsze sprawdź cenę w serwisie.
