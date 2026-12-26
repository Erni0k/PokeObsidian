# Rozwiązywanie problemów i pytania

[English](../troubleshooting.md) · **Polski**

## Dodawanie kart

**„Add card” pokazuje „Open a note first”.**
Karta trafia do otwartej notatki. Otwórz tę, do której chcesz ją dodać, lub kliknij w nią i uruchom polecenie ponownie. Aby dodawać karty bez otwierania notatki, zmień w ustawieniach [**Where new cards go**](adding-cards.md#do-której-notatki-trafiają-karty).

**Kod setu nie jest rozpoznawany (np. zupełnie nowy set).**
Uruchom **Refresh Pokémon sets**, aby pobrać najnowszą listę setów, albo **Rebuild Pokémon set index**, aby zapisać wszystkie kody naraz. Id setu z TCGdex (`sv10-062`) działa zawsze.

**Dodawanie listą pokazuje „unknown set code” dla karty japońskiej lub w innym języku.**
Id setów są inne w każdym języku: japoński `SV7` to *Stellar Miracle*, a angielski `sv07` to *Stellar Crown*. Dodaj język do wiersza, np. `sv7 055 JA`. Komunikat podaje język, w którym jest ten set.

**Szukanej karty nie ma w wynikach.**
- Wybierz język karty na liście **Language**. Niektóre istnieją tylko po japońsku lub w innych językach.
- Szukaj po secie i numerze zamiast po nazwie albo użyj **Add card from Cardmarket link**.
- Jeśli TCGdex nie ma tej karty, użyj **Add card manually**.

**Nie ma wariantu, którego potrzebuję.**
Lista zawiera wersje, które TCGdex zna dla tej karty. Wybierz **Custom…** i wpisz wariant (*Full Art*, *Error* …). Własne warianty są liczone normalnie, ale mogą nie dostać automatycznej ceny.

**Mam kartę bez holo, ale na liście nie ma „Normal”.**
Według TCGdex karta istnieje tylko jako holo. Jeśli Twój egzemplarz naprawdę jest inną wersją, dodaj go z własnym wariantem i zgłoś błąd w danych do TCGdex.

## Ceny

**Po kliknięciu Refresh ceny się nie zmieniają.**
**Refresh** tylko rysuje widok od nowa z cen zapisanych w notatkach. Nowe pobierze **Update prices** (dashboard lub galeria) albo polecenie *Update all collection prices*.

**Karta nie ma ceny.**
TCGdex nie ma danych rynkowych dla tego wariantu w wybranym źródle. Niektóre warianty (np. Shadowless na TCGplayer) celowo zostają bez ceny, zamiast dostać cenę innego. Możesz wpisać ją ręcznie.

**Cena karty z oceną się nie aktualizuje.**
Tak ma być: karty z oceną zachowują cenę wpisaną ręcznie. Zobacz [Karty z oceną](prices.md#karty-z-oceną).

**Dashboard ostrzega o kartach w innej walucie.**
Dzieje się tak po zmianie źródła cen. Uruchom **Update all collection prices**. Karty z oceną i karty ręczne zachowują wpisane ceny, więc wpisz je ponownie w nowej walucie.

**Wykres „Collection value over time” jest pusty.**
Powstaje z wartości zapisywanych przez **Update all collection prices**. Uruchom to polecenie albo ustaw *Auto-update interval*.

**Ceny są inne niż na Cardmarket lub TCGplayer.**
Pochodzą z danych, które TCGdex aktualizuje co jakiś czas (trend z Cardmarket, cena rynkowa z TCGplayer), i są przeliczane według stanu karty. To szacunki, a nie bieżące oferty.

## Widoki

**Dashboard pokazuje „No cards found”.**
Notatki muszą być w folderze z ustawienia **Collection folder** (domyślnie `Pokemon`). Przenieś je tam, zmień ustawienie albo je wyczyść, aby przeszukiwać cały vault.

**Blok setu lub galeria pokazuje „Unknown set”.**
Użyj kodu setu (`DRI`) lub id z TCGdex (`sv10`). Dla nowego setu uruchom najpierw **Refresh Pokémon sets**.

**Ukończenie setu za pierwszym razem wczytuje się wolno.**
Pierwsze wczytanie pobiera każdą kartę setu. Później wszystko jest w pamięci podręcznej i otwiera się od razu. **Refresh prices** klikaj tylko wtedy, gdy chcesz nowych cen.

**Kliknięcie nagłówka kolumny nie sortuje.**
Sortowanie nagłówkiem działa w **trybie odczytu** w tabelach kolekcji. W trybie edycji użyj **Sort collection table**.

## Dane

**Czy mogę edytować tabelę ręcznie?**
Tak, ale nie zmieniaj nagłówków kolumn ani znaczników początku i końca. Zobacz [Ręczna edycja](collection-table.md#ręczna-edycja).

**Ukryty komentarz `<!--k:…-->` został przypadkiem usunięty.**
Wtyczka w miarę możliwości odzyska id karty z pamięci podręcznej na podstawie nazwy i setu. Jeśli się nie uda, usuń wiersz i dodaj kartę ponownie.

**Czy wtyczka działa na telefonie?**
Tak. Wszystkie funkcje działają w mobilnym Obsidianie.

**Jak zrobić kopię zapasową kolekcji?**
Kolekcja to Twoje notatki. Rób kopię vaulta lub synchronizuj go jak zwykle, a dla historii cen dołącz `price-history.json` z folderu wtyczki. Wygodną dodatkową kopią jest eksport CSV.

## Zgłaszanie problemów

Otwórz zgłoszenie na [GitHubie](https://github.com/Erni0k/PokemonCollectionManager/issues). Podaj wersję Obsidiana i wtyczki, system, kroki prowadzące do problemu oraz kartę lub set, których dotyczy. Błędy są też zapisywane w konsoli deweloperskiej (`Ctrl/Cmd + Shift + I`) z przedrostkiem `[pokemon-collection]`.
