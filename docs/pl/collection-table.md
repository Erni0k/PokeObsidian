# Tabela kolekcji

[English](../collection-table.md) · **Polski**

Kolekcja jest zapisana w notatkach jako tabela Markdown. Ta tabela **to Twoje dane**, nie ma żadnej ukrytej bazy. Wszystko inne, co przechowuje wtyczka (obrazki, rzadkość, historia cen), to dane pomocnicze. Poza historią cen można je odtworzyć.

W trybie odczytu tabela wygląda tak:

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/table-dark.webp"><img src="../images/table-light.webp" alt="Tabela kolekcji w notatce z obrazkami kart, setem, numerem, stanem, ceną i miejscem" width="620"></picture>

## Format

```markdown
<!-- pokemon-collection:start -->
| Image | Card | Set | Number | Variant | Cond | Grade | Lang | Qty | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="…/low.png" width="80" alt="Pikachu"> | [Pikachu](https://www.cardmarket.com/…)<!--k:sv10-003:reverse:NM--> | Destined Rivals | 003 | reverse | NM |  | EN | 2 | €4.00 |
| | [Charizard](https://www.cardmarket.com/…)<!--k:base1-4:holo-unlimited:NM:PSA 9--> | Base Set | 4 | holo-unlimited | NM | PSA 9 | EN | 1 | €1500.00 |
<!-- pokemon-collection:end -->
```

Wtyczka czyta i zapisuje tylko tekst między znacznikami `pokemon-collection:start` i `pokemon-collection:end`. Reszty notatki, czyli nagłówków, tekstu i innych tabel, nigdy nie zmienia.

## Kolumny

| Kolumna | Zawartość |
| --- | --- |
| **Image** | Opcjonalna miniatura (ustawienie *Image column in table*). |
| **Card** | Nazwa karty z linkiem do Cardmarket i ukrytym komentarzem z kluczem. |
| **Set** | Nazwa setu. |
| **Number** | Numer nadrukowany na karcie. |
| **Variant** | Wariant: `normal`, `reverse`, `holo`, `holo-1st-edition`, `holo-shadowless` … lub własny tekst. |
| **Cond** | Stan: `NM`, `LP`, `MP`, `HP`, `DMG`. |
| **Grade** | Ocena karty w slabie, np. `PSA 10`. Pusta dla kart bez oceny. |
| **Lang** | Język, np. `EN`, `JA`. |
| **Qty** | Liczba sztuk. |
| **Price** | Cena za sztukę z symbolem waluty (`€` lub `$`). |
| **Location** | Opcjonalnie: [miejsce, w którym trzymasz karty](#miejsca-kart). |

## Miejsca kart

W kolumnie **Location** wpisujesz dowolnym tekstem, gdzie są karty, np. `Binder 2, p. 5`. Domyślnie ta kolumna jest wyłączona. Tabela dostaje ją, gdy *Location column in table* jest włączone albo gdy choć jeden wiersz ma miejsce. Wyłączenie ustawienia nie usuwa miejsc: tabela, która je ma, zachowuje kolumnę.

Miejsce możesz podać przy [dodawaniu karty](adding-cards.md#miejsce-karty), poleceniem **Set location** albo wpisując je w tabeli. Kolumnę `Location` możesz też dodać ręcznie. Zostanie, dopóki choć jeden wiersz jest w niej wypełniony.

**Set location** działa na karcie pod kursorem albo na wszystkich kartach w notatce. Jeśli część kart ma już miejsce, zobaczysz ile i zdecydujesz, czy uzupełnić tylko pozostałe, czy zastąpić wszystkie.

Miejsce opisuje wiersz, ale nie odróżnia kart. Te same karty zostają więc w jednym wierszu, gdziekolwiek leżą. Jeśli egzemplarze są w kilku miejscach, oddziel je średnikiem: `Binder 2; Box 1`. Gdy dwa wiersze łączą się w jeden, np. przy dodawaniu kolejnej sztuki lub porządkowaniu kolekcji, zostają miejsca z obu, każde raz. Dodanie sztuki bez miejsca nie zmienia tego, które już jest.

Podziały wiersza, znaczniki komentarzy HTML (`<!--`, `-->`) i `%%` uszkodziłyby tabelę, więc wtyczka zamienia je na spację. Znak `|` przy ręcznej edycji wpisz jako `\|`.

> **Kilka urządzeń:** wersje wtyczki starsze niż 1.4.0 nie znają tej kolumny i przy najbliższym zapisie tabeli usuną ją razem z zawartością. Zanim zaczniesz wpisywać miejsca, zaktualizuj wtyczkę na wszystkich urządzeniach, które korzystają z tego vaulta.

## Ukryty komentarz z kluczem

Każda komórka Card kończy się komentarzem HTML, np. `<!--k:sv10-003:reverse:NM-->`. Zawiera klucz wiersza: **id karty : wariant : stan [: ocena]**. W trybie odczytu go nie widać. Razem z kolumną **Lang** decyduje, które wiersze są takie same. Dzięki niemu wtyczka rozpoznaje wiersz nawet po zmianie nazwy karty lub setu, a tabela nie potrzebuje osobnej kolumny z id.

Jeśli komentarz zniknie, wtyczka spróbuje odzyskać id karty z pamięci podręcznej na podstawie nazwy i setu. Gdy to się nie uda, wiersz nadal zostaje i jest liczony, ale jego ceny nie da się już zaktualizować automatycznie.

## Ręczna edycja

Tabelę możesz zmieniać bezpośrednio w trybie edycji:

- **Qty**, **Price**, **Lang**, **Set**, **Number** i **Location** możesz zmieniać dowolnie.
- **Cond** i **Grade** też. Ważniejsza jest widoczna komórka, a ukryty komentarz zaktualizuje się przy następnym zapisie tabeli.
- Aby usunąć kartę, usuń jej wiersz.
- Nie zmieniaj nagłówków kolumn ani dwóch komentarzy ze znacznikami tabeli.

Starsze tabele, np. z widoczną kolumną ID albo bez kolumn Cond i Grade, nadal działają. Przy następnym zapisie dostaną obecny format.

## Sortowanie

- **Sort collection table** (polecenie): wybierz pole (nazwa karty, set, numer, wariant, język, stan, ocena, liczba sztuk, cena, miejsce) i kierunek. Dotyczy tabeli w bieżącej notatce.
- **Kliknięcie nagłówka kolumny** w trybie odczytu sortuje według niej, a drugie kliknięcie odwraca kolejność. Cena, liczba sztuk, numer i ocena zaczynają od największych. Kolejność zapisuje się w notatce.
- **Keep table sorted** (ustawienie): sortuje tabelę automatycznie według wybranego pola i kierunku po każdym dodaniu kart i każdej aktualizacji cen.

Numery są sortowane według wartości (`9` przed `10`, `TG05` po `TG04`), stany od NM do DMG, a oceny według wartości. Miejsca także (`p. 9` przed `p. 10`), a karty bez miejsca są zawsze na końcu.

## Oznaczenia cen

W trybie odczytu najedź na cenę, aby zobaczyć, skąd pochodzi i kiedy ją zaktualizowano („Cardmarket price · updated 3 days ago”). Wyróżnione są ceny starsze, niż pozwala ustawienie *Stale price after*, oraz ceny w innej walucie niż waluta wybranego źródła.

## Miniatury

Gdy *Image column in table* jest włączone (domyślnie), każdy wiersz ma mały obrazek karty o szerokości do 80 px. Zmiana ustawienia zadziała przy następnym zapisie tabeli, np. po dodaniu karty, aktualizacji cen lub sortowaniu. Obrazki są pobierane z TCGdex podczas wyświetlania notatki i nie zapisują się w vaulcie.
