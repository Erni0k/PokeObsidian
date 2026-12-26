# Talie

[English](../decks.md) · **Polski**

Wklej listę talii do notatki, aby zobaczyć, które karty masz, w jakich wersjach i ile kosztują brakujące.

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/deck-dark.webp"><img src="../images/deck-light.webp" alt="Talia, w której masz 49 z 60 kart, i koszt brakujących" width="620"></picture>

## Tworzenie talii

Uruchom **Create deck**, wpisz nazwę i, jeśli ją masz, wklej listę talii. Notatka z blokiem `pokemon-deck` powstanie w folderze `Decks` wewnątrz folderu kolekcji. Blok możesz też dodać samodzielnie do dowolnej notatki:

````markdown
```pokemon-deck
Pokémon: 3
4 Dreepy TWM 128
4 Drakloak TWM 129
3 Dragapult ex TWM 130

Energy: 1
3 Basic {R} Energy SVE 2
```
````

Aby zmienić talię, edytuj listę w bloku albo użyj [widoku Decks](#widok-decks).

## Widok Decks

Otworzysz go ikoną warstw na pasku bocznym albo poleceniem **Open decks**. Pokazuje wszystkie talie z folderu kolekcji z liczbą posiadanych i brakujących kart oraz kosztem brakujących. Kliknięcie nazwy otwiera notatkę. **Create deck** tworzy nową talię, także z wklejonej listy.

**Edit** otwiera talię w widoku:

- **Dodawanie karty.** Szukaj po angielskiej nazwie, opcjonalnie z numerem, albo po kodzie setu i numerze (`TWM 128`). Kliknięcie wyniku dodaje jedną sztukę. Jeśli kod setu nie zostanie znaleziony, naciśnij Enter, a wtyczka będzie wczytywać kolejne sety, aż go znajdzie.
- **Zmiana i usuwanie kart** przyciskami w wierszu karty.
- **Add missing to wishlist** dodaje do [wishlisty](lists.md) najtańszą wersję każdej brakującej karty. Gdy masz kilka wishlist, wybierasz jedną, a gdy nie masz żadnej, powstaje nowa. Sztuki, które już na niej są, liczą się w każdej wersji działającej tak samo, więc ponowne kliknięcie nic nie doda. Z tego powodu dwie talie, którym brakuje tej samej karty, nie sumują się na jednej wishliście. Jeśli części cen nie da się wczytać, zobaczysz informację, że karta może nie być najtańszą wersją. Wishlista pokazuje zwykłą cenę wersji, która bywa niższa niż jej najtańsza oferta.

Każda zmiana zapisuje się w bloku talii w notatce, tak jakby wpisano ją ręcznie. Reszta notatki, komentarze, nagłówki i nieczytelne dla wtyczki wiersze zostają bez zmian, więc nagłówek taki jak `Pokémon: 10` zachowuje starą liczbę. Wiersze, których nie da się odczytać lub znaleźć, możesz zmienić tylko w notatce.

Jeśli notatka ma kilka bloków `pokemon-deck`, każdy jest osobną talią.

## Złożone talie

Włącz **Built** przy talii, którą masz fizycznie złożoną. Jej karty są wtedy zajęte i inne talie ich nie liczą. Talia, której brakuje takiej karty, pokazuje, w której złożonej talii ona jest. To atrybut notatki, więc możesz go ustawić także tam:

```yaml
---
pokemon-deck-built: true
---
```

- Karty mogą rezerwować tylko talie z folderu kolekcji. Atrybut dotyczy wszystkich talii w notatce.
- Jeśli dwie złożone talie potrzebują tych samych sztuk, dostaje je pierwsza według nazwy.
- Niezłożone talie niczego nie rezerwują, więc dwie z nich mogą liczyć tę samą wolną sztukę.

**Find trade candidates** zatrzymuje karty potrzebne w taliach, wszystkich lub tylko złożonych. → [Karty potrzebne w taliach](lists.md#karty-potrzebne-w-taliach)

## Kopiowanie talii do TCG Live

**Copy for TCG Live**, w bloku i w edytorze widoku Decks, kopiuje talię do schowka w formacie Pokémon TCG Live. Wklej ją w grze jako import talii albo do nowej talii we wtyczce, aby otrzymać taką samą.

- Listy z PokemonCard.io są tłumaczone: `4 Dreepy sv6-128` zmienia się w `4 Dreepy TWM 128`. Karty promo, z Trainer Gallery i innych podzbiorów dostają kody używane w grze, np. `PR-SV 44` i `CRZ-GG 59`.
- Każdy wiersz zachowuje swoją wersję karty, nawet jeśli jej nie masz. Komentarze nie są kopiowane.
- Karta, dla której format TCG Live nie ma kodu, np. jedna z pierwszych kart promo, jest pomijana, a komunikat podaje wiersz. Tak samo dzieje się z wierszami, których nie da się odczytać lub wczytać.
- Jeśli wersja z wiersza nie zostanie znaleziona, wiersz zapisany już w formacie TCG Live jest kopiowany bez zmian. Dla trenera lub energii z innej listy wpisywana jest wersja, która działa tak samo. Komunikat o tym informuje.

Gra może nadal odrzucić kartę, której nie ma, jak większość kart sprzed Sun & Moon.

## Obsługiwane listy

| Źródło | Przykładowy wiersz |
| --- | --- |
| Pokémon TCG Live (*Export* w edytorze talii) | `4 Dreepy TWM 128`, `2 Bibarel CRZ-GG 25`, `3 Basic {R} Energy Energy 10` |
| PokemonCard.io | `4 Dreepy sv6-128` |

Nagłówki (`Trainer: 35`, `Total Cards: 60`), puste wiersze oraz wiersze zaczynające się od `//` lub `#` są pomijane. Każdy inny wiersz, którego nie da się odczytać lub znaleźć, blok pokazuje jako błąd z numerem wiersza.

O tym, która karta jest liczona, decydują kod setu i numer. Jeśli należą do innej karty niż nazwa w wierszu, blok to zgłasza. Trener lub energia, których setu albo numeru nie znaleziono, są wyszukiwane po angielskiej nazwie, bo TCG Live ma własne kody dla niektórych wersji promo.

## Które karty się liczą

- Liczy się każda wersja, która **działa tak samo w grze**, niezależnie od setu, języka, wariantu, stanu i oceny. Jeśli na liście jest Ultra Ball z jednego setu, a masz go z innego, karta jest zaliczona.
- Karty o tej samej nazwie, które działają inaczej, się nie liczą. Jest na przykład kilka różnych *Charizard ex*.
- Dwie wersje tej samej karty na jednej liście dzielą się posiadanymi sztukami.
- Liczą się tylko notatki kolekcji, a nie wishlisty i listy wymiany. Sztuki z innych [złożonych talii](#złożone-talie) są zarezerwowane i się nie liczą.
- Talia nigdy nie zmienia liczby ani wartości kart w kolekcji.

**To check** oznacza wersje, które są prawdopodobnie tą samą kartą, ale ich tekst w TCGdex się różni lub jest niepełny, jak u wielu starszych trenerów. Nie są liczone jako posiadane. Porównaj ich tekst z obecnym, aby sprawdzić, czy możesz nimi grać.

Japońskie Pokémony są dopasowywane do angielskich wersji. Japońskich trenerów i energii oraz kart po koreańsku, chińsku, indonezyjsku i tajsku nie da się dopasować, więc nie są liczone.

## Co pokazuje blok

- **Ile kart z listy masz**, ilu brakuje lub nie znaleziono i ile kosztują brakujące w najtańszych wersjach. Ceny pochodzą z wybranego [źródła cen](prices.md#źródła-cen). Jeśli najtańsza oferta wersji kosztuje więcej niż jej zwykła cena, liczy się oferta. Wersje japońskie i te do sprawdzenia są pomijane.
- **Ostrzeżenia**, gdy lista nie ma 60 kart albo ma więcej niż 4 karty o tej samej nazwie (podstawowych energii to nie dotyczy).
- **Każdą kartę** z liczbą posiadanych i potrzebnych sztuk, Twoje wersje i [miejsca, w których je trzymasz](collection-table.md#miejsca-kart), jeśli są wpisane. Gdy sztuk brakuje, także złożone talie, które ich używają, i najtańszą wersję do kupienia.
- **Legalność w formacie Standard**, tylko informacyjnie. Karta jest legalna, jeśli legalna jest dowolna wersja, która działa tak samo.

Blok i widok Decks odświeżają się, gdy zmienią się karty lub talie. Przy pierwszym wyświetleniu talii jej karty są wczytywane z TCGdex. Później pochodzą z pamięci podręcznej, więc talie działają też bez internetu.
