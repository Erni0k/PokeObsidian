# Wishlista i listy wymiany

[English](../lists.md) · **Polski**

Oprócz posiadanych kart możesz prowadzić listy tych, których szukasz, i tych, które chcesz wymienić. Mają ten sam format tabeli i te same polecenia do dodawania kart.

## Rodzaje list

Rodzaj listy ustawiasz w atrybutach notatki (frontmatter):

```yaml
---
pokemon-list: wishlist
---
```

| `pokemon-list` | Znaczenie |
| --- | --- |
| *(brak)* lub `collection` | Karty, które masz. Tak działa każda notatka domyślnie |
| `wishlist` | Karty, które chcesz zdobyć |
| `trade` | Karty, które chcesz wymienić |

Najszybciej utworzysz listę poleceniem **Create wishlist / trade note**. Wybierz rodzaj i nazwę, a wtyczka utworzy w folderze kolekcji notatkę z tym atrybutem i pustą tabelą.

Aby dodać karty do listy, otwórz ją i użyj dowolnego [sposobu dodawania](adding-cards.md). Otwarta wishlista lub lista wymiany zawsze przyjmuje karty, niezależnie od ustawienia *Where new cards go*.

Brakujące karty mogą dodać do wishlisty także [widok Decks](decks.md#widok-decks) i [kolekcja Pokémona lub ilustratora](collections.md#lista).

## Jak liczone są listy

- Statystyki i wykresy dashboardu, zapisywana wartość kolekcji i galeria w trybie `folder` liczą tylko notatki **kolekcji**.
- Wishlisty i listy wymiany mają na dashboardzie własne kafelki: *Wishlist · N cards · cost €X* i *Trade · N cards · value €X*.
- Ta sama karta w kolekcji i na wishliście jest liczona w każdym z tych miejsc osobno.
- **Update all collection prices** aktualizuje ceny na wszystkich listach, więc koszt wishlisty jest zawsze bieżący.

## Przenoszenie karty z wishlisty do kolekcji

Gdy zdobędziesz kartę z wishlisty:

1. Otwórz wishlistę w trybie edycji i ustaw kursor w wierszu karty.
2. Uruchom **Move card to collection** i wybierz notatkę kolekcji.

Karta trafi do tej notatki i zniknie z wishlisty. Jeśli jest tam już wiersz z tą samą kartą, wariantem, stanem, oceną i językiem, wiersze się połączą. [Miejsce](collection-table.md#miejsca-kart) karty zostaje, obok miejsca z wiersza, z którym się łączy.

## Szukanie kart na wymianę

Uruchom **Find trade candidates**, aby zobaczyć wszystkie karty, które masz w kolekcji **więcej niż raz** w tym samym języku, z liczbą wolnych sztuk i ich wartością. Zawsze zostaje jedna sztuka każdej karty oraz te, których potrzebują Twoje [talie](#karty-potrzebne-w-taliach). Kliknij **Add to trade note…**, aby zapisać wolne sztuki na liście wymiany:

- Jeśli nie masz takiej listy, powstanie nowa o nazwie *Trade*.
- Jeśli masz jedną, wtyczka jej użyje. Jeśli masz kilka, wybierzesz jedną z nich.

Jeśli karty mają [miejsce](collection-table.md#miejsca-kart), widać je pod każdą kartą. Trafia ono też do tych wierszy listy wymiany, które go nie mają. Wiersz z wpisanym miejscem zachowuje je, więc po przełożeniu kart zmień je również tam.

Liczba sztuk na liście wymiany to zawsze liczba wolnych sztuk. Możesz więc uruchomić polecenie ponownie w dowolnej chwili, aby ją zaktualizować. Karta, którą masz więcej niż raz, ale której wszystkie sztuki są potrzebne w taliach, znika z listy. Pozostałe wiersze się nie zmieniają.

### Karty potrzebne w taliach

Jeśli masz w folderze kolekcji [talie](decks.md) (inne się nie liczą), potrzebne w nich sztuki nie są wolne. Pod każdą kartą widać, ile sztuk zostaje i dla których talii, np. *Keep 4 for Dragapult*. W polu **Keep cards for** wybierasz, czy chronić karty wszystkich talii (domyślnie), czy tylko [złożonych](decks.md#złożone-talie).

- **Liczy się każda wersja, która działa tak samo**, tak samo jak w talii. Jeśli talia potrzebuje 4 Ultra Ball, a masz po 3 sztuki dwóch wersji, zostają 4 z 6. Najpierw zostają najtańsze wersje, a na końcu te bez ceny w bieżącej walucie.
- **Sztuka, która zawsze zostaje, też się liczy.** Przy 5 sztukach i talii, która potrzebuje 4, na wymianę zostaje 1.
- **Każda złożona talia zatrzymuje własne sztuki. Niezłożone dzielą się nimi**, bo nie rezerwują kart. Dwie niezłożone talie z 4 Ultra Ball zatrzymują razem 4 sztuki, a dwie złożone 8. Oddanie wolnych sztuk nie zmienia liczby kart, które według tych talii masz.
- **To check** oznacza kartę, która może być inną wersją karty brakującej w talii. Nie jest chroniona, więc przed wymianą porównaj jej tekst.
- Jeśli części kart z talii nie udało się wczytać albo wiersz listy jest nieczytelny, okno podaje talię i te wiersze. Karty potrzebne w talii mogą wtedy pojawić się jako wolne. **Retry** wczytuje je ponownie.
