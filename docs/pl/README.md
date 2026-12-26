# Pokemon Collection Manager: dokumentacja

[English](../README.md) · **Polski**

Te przewodniki opisują wszystkie funkcje wtyczki. Jeśli dopiero zaczynasz, przeczytaj najpierw **Pierwsze kroki**.

Wtyczka jest po angielsku, więc nazwy poleceń, przycisków i ustawień podajemy tu tak, jak je zobaczysz na ekranie, np. **Add card**.

## Podstawy

1. [Pierwsze kroki](getting-started.md): instalacja, pierwsza notatka z kolekcją i pierwsza karta.
2. [Dodawanie kart](adding-cards.md): wszystkie sposoby dodawania, warianty, stan, ocena i języki.
3. [Tabela kolekcji](collection-table.md): jak zapisane są dane i jak je bezpiecznie edytować.
4. [Ceny](prices.md): źródła cen, aktualizacja, ceny według stanu, karty z oceną i historia cen.

## Widoki w notatkach

- [Dashboard](dashboard.md): blok `pokemon-dashboard`.
- [Ukończenie setu](set-completion.md): blok `pokemon-set`.
- [Galeria i segregator](gallery.md): blok `pokemon-gallery`.
- [Kolekcje Pokémonów i ilustratorów](collections.md): blok `pokemon-collect`.
- [Talie](decks.md): blok `pokemon-deck` i widok Decks.
- Wykres ceny karty: blok `pokemon-card`, opisany w części [Historia cen](prices.md#historia-cen).

## Porządkowanie i przenoszenie danych

- [Wishlista i listy wymiany](lists.md)
- [Import i eksport CSV](csv.md)

## Informacje

- [Polecenia](commands.md)
- [Ustawienia](settings.md)
- [Dane, sieć i prywatność](data-and-privacy.md)
- [Rozwiązywanie problemów i pytania](troubleshooting.md)
- [Dla programistów](../development.md) (po angielsku)
- [Lista zmian](../../CHANGELOG.md) (po angielsku)

## Słowniczek

| Pojęcie | Znaczenie |
| --- | --- |
| **Notatka kolekcji** | Każda notatka z tabelą kolekcji, czyli tabelą między znacznikami początku i końca dodanymi przez wtyczkę. |
| **Folder kolekcji** | Folder, w którym wtyczka szuka notatek kolekcji (domyślnie `Pokemon`). Korzystają z niego dashboard, polecenie **Update all collection prices**, galeria w trybie folderu i eksport CSV. |
| **Kod setu** | Krótki kod nadrukowany na kartach, używany też przez Cardmarket, np. `DRI` dla *Destined Rivals*. |
| **Id setu** | Oznaczenie setu w TCGdex, np. `sv10`. Id karty to `{id setu}-{numer}`, np. `sv10-003`. |
| **Wariant** | Konkretna wersja druku karty: Normal, Reverse Holo, Holo, 1st Edition, Shadowless, karta ze stemplem, jumbo albo własny opis. |
| **Karta bez oceny i z oceną** | Karta bez oceny (raw) ma stan: NM, LP, MP, HP lub DMG. Karta z oceną (graded) jest zamknięta w slabie i ma ocenę, np. `PSA 10`. |
| **Cena rynkowa** | Cena wariantu w stanie Near Mint z wybranego źródła cen (Cardmarket lub TCGplayer). |
