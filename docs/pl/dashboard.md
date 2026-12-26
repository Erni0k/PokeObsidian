# Dashboard

[English](../dashboard.md) · **Polski**

Dashboard podsumowuje wszystkie notatki kolekcji z wybranego folderu. Jest blokiem kodu w notatce, więc możesz go wstawić w dowolnym miejscu, połączyć z własnym tekstem albo mieć kilka.

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/dashboard-dark.webp"><img src="../images/dashboard-light.webp" alt="Dashboard z podsumowaniem, wartością w czasie i najcenniejszymi kartami" width="620"></picture>

## Tworzenie dashboardu

Uruchom **Create dashboard note**, aby utworzyć lub otworzyć `Pokemon/Pokémon Dashboard.md`, albo dodaj do dowolnej notatki ten blok:

````markdown
```pokemon-dashboard
```
````

Blok nie ma opcji. Jego treść jest obliczana przy każdym otwarciu notatki.

### Przyciski

| Przycisk | Co robi |
| --- | --- |
| **Update prices** | Pobiera aktualne ceny dla wszystkich notatek z folderu kolekcji, zapisuje wartość kolekcji i rysuje dashboard od nowa. Działa tak samo jak polecenie *Update all collection prices*. |
| **Refresh** | Rysuje dashboard od nowa z cen zapisanych już w notatkach. Nie łączy się z siecią. |

## Co pokazuje

### Stan cen

Wiersz taki jak *Prices from Cardmarket (EUR) · updated 2 h ago* z liczbą kart, których cena jest starsza, niż pozwala *Stale price after*. Jeśli część kart ma jeszcze ceny w innej walucie (po zmianie źródła cen), ostrzeżenie informuje, że nie są wliczone do sum.

### Statystyki

| Kafelek | Znaczenie |
| --- | --- |
| Total cards | Suma wszystkich sztuk |
| Unique cards | Liczba różnych wierszy: karta, wariant, stan, ocena i język |
| Total value | Suma liczby sztuk × cena w bieżącej walucie |
| Average card value | Wartość całkowita ÷ liczba kart |
| Most expensive | Karta z najwyższą ceną |
| Largest set | Set, z którego masz najwięcej kart |
| Sets owned | Liczba różnych setów |
| Graded | Liczba i wartość kart z oceną (jeśli jakieś masz) |
| Wishlist | Karty z wishlist i ich koszt (jeśli masz wishlistę) |
| Trade | Karty z list wymiany i ich wartość (jeśli masz taką listę) |

Statystyki liczą tylko notatki **kolekcji**. Wishlisty i listy wymiany mają własne kafelki. Zobacz [Wishlista i listy wymiany](lists.md).

### Wykresy i listy

- **Collection value over time**: wartość kolekcji w czasie, jeden punkt na każde uruchomienie *Update all collection prices*, w bieżącej walucie.
- **Most valuable cards**: 10 najcenniejszych kart z obrazkiem, ceną, językiem (jeśli jest inny niż preferowany) i notatkami, w których są. Kliknięcie karty otwiera historię jej ceny.
- **Biggest movers**: największe wzrosty i spadki cen od poprzedniej aktualizacji lub w ciągu ostatnich 30 dni.
- **Collection by set** i **Collection by rarity**: wykresy kołowe według liczby sztuk.
- **Collection by condition**: stany kart bez oceny oraz karty z oceną według firmy (gdy jest więcej niż jedna grupa).
- **Collection growth**: liczba różnych kart w czasie, według daty pierwszego dodania.

## Wskazówki

- Wykres wartości rośnie tylko przy aktualizacji cen, czyli po kliknięciu **Update prices** lub uruchomieniu *Update all collection prices*. Aby działo się to samo, ustaw *Auto-update interval*.
- Dashboard korzysta z ustawienia **Collection folder**. Jeśli pokazuje „No cards found”, sprawdź, czy notatki są w tym folderze, albo wyczyść ustawienie, aby przeszukiwać cały vault.
