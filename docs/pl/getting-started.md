# Pierwsze kroki

[English](../getting-started.md) · **Polski**

Ten przewodnik prowadzi od instalacji do działającej kolekcji z dashboardem. Zajmie to około pięciu minut.

## 1. Zainstaluj i włącz wtyczkę

Wtyczka jest w oficjalnym katalogu Obsidiana. Otwórz **Ustawienia → Wtyczki społeczności** (*Settings → Community plugins*) i w razie potrzeby wyłącz tryb ograniczony (*Restricted mode*). Kliknij **Przeglądaj** (*Browse*), wyszukaj **Pokemon Collection Manager**, a potem kliknij **Zainstaluj** (*Install*) i **Włącz** (*Enable*). Instalację ręczną opisuje [README](../../README.pl.md#instalacja).

Wymagania: Obsidian **1.5.0** lub nowszy, na komputerze albo telefonie, oraz internet do wyszukiwania kart.

## 2. Sprawdź podstawowe ustawienia

Otwórz ustawienia **Pokemon Collection Manager** i przejrzyj:

- **Preferred language**: język, w którym wtyczka wyszukuje karty oraz pobiera nazwy i obrazki (domyślnie `EN`). W oknie wyszukiwania możesz zawsze wybrać inny.
- **Price source**: źródło cen, *Cardmarket (EUR)* lub *TCGplayer (USD)*.
- **Collection folder**: folder, w którym wtyczka szuka notatek kolekcji (domyślnie `Pokemon`). Puste pole oznacza cały vault (po polsku w Obsidianie: sejf).

Wszystkie opcje opisuje strona [Ustawienia](settings.md).

## 3. Utwórz notatkę kolekcji

Utwórz notatkę w folderze kolekcji, na przykład `Pokemon/Binder 1.md`. To zwykła notatka, więc wokół tabeli możesz pisać, co chcesz. Kolekcję możesz podzielić na dowolną liczbę notatek, np. po jednej na segregator, set lub pudełko. Dashboard zliczy je wszystkie razem.

Wtyczka może też sama tworzyć i wybierać notatki według rzadkości lub setu. Zmień wtedy ustawienie [**Where new cards go**](adding-cards.md#do-której-notatki-trafiają-karty) i pomiń ten krok.

## 4. Dodaj pierwszą kartę

1. Otwórz notatkę i uruchom **Add card** z palety poleceń (`Ctrl/Cmd + P`).
2. Wpisz nazwę karty, np. `Pikachu`, albo kod setu i numer, np. `DRI 062`. Wyniki pojawiają się podczas pisania, a **Enter** wyszukuje od razu.
3. Kliknij właściwą kartę.
4. W następnym oknie wybierz **wariant**, **stan** (lub **ocenę** dla kart w slabach), **język**, **liczbę sztuk** i **cenę**. Cena jest już uzupełniona ze źródła cen, ale możesz ją zmienić.
5. Kliknij **Add to note**.

Za pierwszym razem wtyczka wstawi tabelę na końcu notatki. Potem będzie dodawać wiersze albo zwiększać liczbę sztuk w istniejących. Okno wyszukiwania zostaje otwarte, więc możesz od razu dodawać kolejne karty. Na koniec kliknij **Done**.

Inne sposoby, czyli linki z Cardmarket, listy i karty wpisywane ręcznie, opisuje strona [Dodawanie kart](adding-cards.md).

## 5. Obejrzyj kolekcję

- Uruchom **Create dashboard note**, aby utworzyć `Pokemon/Pokémon Dashboard.md` z aktualnym [dashboardem](dashboard.md).
- Uruchom **Update all collection prices**, gdy chcesz pobrać nowe ceny. Każde uruchomienie dodaje też punkt do wykresu wartości kolekcji.
- Dodaj do dowolnej notatki [galerię](gallery.md), aby przeglądać karty jako obrazki:

  ````markdown
  ```pokemon-gallery
  ```
  ````

- Śledź set w bloku [ukończenia setu](set-completion.md):

  ````markdown
  ```pokemon-set
  DRI
  ```
  ````

## Co dalej

- Załóż wishlistę lub listę wymiany: [Wishlista i listy wymiany](lists.md).
- Masz kolekcję w innej aplikacji? [Zaimportuj plik CSV](csv.md).
- Zobacz, skąd się biorą ceny: [Ceny](prices.md).
