# Dodawanie kart

[English](../adding-cards.md) · **Polski**

Karty możesz dodawać na pięć sposobów. Domyślnie trafiają do **otwartej notatki**, więc najpierw otwórz tę, do której chcesz coś dodać. Wtyczka może też [wybierać notatkę za Ciebie](#do-której-notatki-trafiają-karty). Wszystkie sposoby działają w trybie edycji i w trybie odczytu.

| Sposób | Kiedy się przydaje |
| --- | --- |
| [Wyszukiwanie](#wyszukiwanie) | Na co dzień: szukasz karty po nazwie, secie lub numerze |
| [Kod setu i numer](#kod-setu-i-numer) | Najszybszy sposób, gdy masz kartę w ręku |
| [Link z Cardmarket](#link-z-cardmarket) | Karty znalezione lub kupione na Cardmarket |
| [Dodawanie listą](#dodawanie-listą) | Wiele kart naraz z wpisanej lub wklejonej listy, w dowolnych językach |
| [Karta ręczna](#karty-ręczne) | Karty, których nie zna TCGdex |

## Wyszukiwanie

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/add-dark.webp"><img src="../images/add-light.webp" alt="Okno Add card z wynikami wyszukiwania Charizard ex" width="420"></picture>

Uruchom **Add card**. Okno wyszukiwania ma cztery pola:

- **Card name**: dowolna część nazwy (`pika`, `Charizard ex`).
- **Card number**: numer karty (`58`, `062`, `TG05`). Zera na początku nie mają znaczenia.
- **Set**: nazwa lub kod setu. Podczas pisania pojawiają się pasujące sety, a wybranie jednego ogranicza wyszukiwanie do niego.
- **Language**: język, w którym wtyczka przeszukuje TCGdex, np. `JA` dla kart japońskich. Nazwy setów są tłumaczone, więc podpowiedzi zależą od tego wyboru.

Wyniki pojawiają się podczas pisania. Pełne wyszukiwanie uruchamia **Enter** lub przycisk **Search**. Każdy wynik pokazuje nazwę karty, kod setu i numer, a przy włączonym *Enable image previews* także obrazek. Kliknij wynik, aby przejść do [wyboru wariantu](#wariant-stan-ocena-i-cena).

Po dodaniu karty okno zostaje otwarte, a licznik pokazuje, ile kart już dodano. Set i język zostają, a nazwa i numer się czyszczą, więc możesz od razu wpisać następną kartę. Okno zamyka przycisk **Done**.

## Kod setu i numer

W polu **Card number** (lub w polu nazwy) wpisz kod setu i numer karty, tak jak są nadrukowane na dole karty:

```
DRI 062
DRI062
dri-062
sv10-062
```

Działa zarówno krótki kod setu (`DRI`), jak i id setu z TCGdex (`sv10`). Kody z innych języków też działają, np. francuski `RVD` znajduje *Destined Rivals*.

Gdy pasuje tylko jedna karta, od razu otwiera się wybór wariantu. Jeśli wtyczka nie zna kodu, sprawdza go w tle w TCGdex. Aby wszystkie kody działały od razu i bez internetu, uruchom raz **Rebuild Pokémon set index** (zobacz [Polecenia](commands.md)).

## Link z Cardmarket

Uruchom **Add card from Cardmarket link** i wklej adres strony pojedynczej karty, np.:

```
https://www.cardmarket.com/en/Pokemon/Products/Singles/Destined-Rivals/Pikachu-DRI062
```

Wtyczka odczyta z linku nazwę, set i numer, a potem otworzy uzupełnione okno wyszukiwania. Zostaje tylko wybrać wariant. Działają też linki z kodami promo (`…/Trick-or-Trade-2023/Pikachu-BOO23PAL-062`) i linki do wyszukiwania (`…/Search?searchString=…`).

## Dodawanie listą

Uruchom **Bulk add cards from list** i wpisz po jednej karcie w wierszu:

```
KOD NUMER [xSZTUKI] [wariant] [stan] [ocena] [język]
```

Przykłady:

```
DRI 062
DRI 062 x2 reverse LP
PAF 091 holo PSA10
sv10-021 3x
swsh12.5 GG01 holo
sv7 055 JA
# wiersze zaczynające się od # są pomijane
```

- **Liczbę sztuk** zapisz jako `x2`, `2x` lub `×2`.
- **Wariant** to dowolny tekst (`reverse`, `holo`, `holo 1st`, `Reverse Holo` …), dopasowywany do prawdziwych wersji karty. Jeśli karta takiej nie ma, tekst zostaje jako własny wariant i pojawia się ostrzeżenie.
- **Stan** to `NM`, `LP`, `MP`, `HP` lub `DMG` (domyślnie `NM`).
- **Ocena** to firma i liczba, np. `PSA10`, `CGC 9.5`, `BGS 9`.
- **Język** to kod języka z TCGdex, np. `JA`, `FR` lub `ZH-TW` (domyślnie *Preferred language*). Id setów różnią się między językami: japoński `SV7` (*Stellar Miracle*) nie jest setem angielskim. Dlatego przy kartach nieangielskich podawaj język. Na jednej liście możesz mieszać języki.
- **Miejsce** nie jest częścią wiersza. Przy włączonym *Location column in table* jedno pole [Location](#miejsce-karty) dotyczy wszystkich kart z listy.

Jeśli kodu setu nie ma w danym języku, komunikat podaje język, w którym jest (np. *it exists in JA (ステラミラクル): add JA to the line*), albo podpowiada angielskie id z zerem (`sv7` → `sv07`).

Kliknij **Add all**. Rozpoznane karty zostaną wstawione razem, jednym zapisem na notatkę. Pozostałe wiersze zostają w polu razem z przyczyną, więc możesz je poprawić i dodać ponownie.

## Karty ręczne

Niektórych kart nie ma w TCGdex, np. części zestawów promo, wydań regionalnych i błędnodruków. Uruchom wtedy **Add card manually** albo kliknij **Add manually** w oknie wyszukiwania i wpisz samodzielnie nazwę, set, numer, wariant, stan, ocenę, język, liczbę sztuk i cenę.

Takie karty są liczone i widoczne na dashboardzie jak wszystkie inne, ale nie mają obrazka ani automatycznej ceny. Obowiązuje cena, którą wpiszesz.

## Wariant, stan, ocena i cena

Po wybraniu karty drugie okno pokazuje jej set, numer, rzadkość i link do strony na Cardmarket.

| Pole | Opis |
| --- | --- |
| **Variant** | Tylko wersje, które karta naprawdę ma według TCGdex, np. *Normal*, *Reverse Holo*, *Holo*, *Holo (1st Edition)*, *Holo (Shadowless)*, karty ze stemplem lub jumbo. Karta wydana tylko jako holo nie ma na liście *Normal*. Inne wersje (*Full Art*, *Alt Art*, *Error*) wpiszesz po wybraniu **Custom…**. |
| **Condition** | Stan: `NM` Near Mint, `LP` Lightly Played, `MP` Moderately Played, `HP` Heavily Played, `DMG` Damaged. Cena zmienia się według [mnożnika stanu](prices.md#ceny-według-stanu). |
| **Grade** | Ocena. Dla kart bez oceny zostaw puste, dla slabów wpisz np. `PSA 10` lub `CGC 9.5`. Karty z oceną nigdy nie są wyceniane automatycznie. |
| **Language** | Oznaczenie wpisywane do kolumny Lang, np. `EN`, `JA`. |
| **Quantity** | Liczba sztuk. Domyślna pochodzi z ustawienia *Default quantity*. |
| **Price** | Uzupełniana ze źródła cen dla wariantu i stanu. Możesz ją zmienić. |
| **Location** | Miejsce, w którym trzymasz kartę. Widoczne tylko przy włączonym *Location column in table*. |

### Miejsce karty

Przy włączonym [*Location column in table*](settings.md#tabele) okna dodawania mają pole **Location**, w którym wpiszesz np. `Binder 2, p. 5`. Podczas pisania pojawiają się miejsca używane już w kolekcji. Kilka miejsc oddziel średnikiem (`Binder 2; Box 1`), a podpowiedzi będą dotyczyć ostatniego. Jeśli karta ma już wiersz, nowe miejsce zostanie dopisane do tych, które w nim są. → [Miejsca kart](collection-table.md#miejsca-kart)

### Powtarzające się karty

Wiersz wyznaczają **karta, wariant, stan, ocena i język**. Dodanie tej samej kombinacji zwiększa liczbę sztuk w wierszu i odświeża cenę. Inny wariant, stan, ocena lub język dostaje własny wiersz. Dlatego egzemplarz Near Mint i Lightly Played albo angielski i niemiecki tej samej karty są liczone osobno.

## Do której notatki trafiają karty

Ustawienie **Where new cards go** decyduje, do której notatki trafiają nowe karty. Dotyczy wszystkich pięciu sposobów dodawania.

| Opcja | Dokąd trafi karta Common z *Destined Rivals* |
| --- | --- |
| **Open note** (domyślnie) | Do otwartej notatki |
| **By rarity** (według rzadkości) | `Pokemon/Common.md` |
| **By set** (według setu) | `Pokemon/Destined Rivals.md` |
| **By set and rarity** (według setu i rzadkości) | `Pokemon/Destined Rivals/Common.md` |
| **Custom path** (własna ścieżka) | Np. `Cards/{set} - {rarity}` → `Pokemon/Cards/Destined Rivals - Common.md` |

Przy każdej opcji oprócz *Open note*:

- Nie musisz mieć otwartej notatki. Jeśli otwarta jest [wishlista lub lista wymiany](lists.md), karta trafi właśnie do niej.
- Karty nigdy nie trafiają same do wishlisty ani listy wymiany, która nie jest otwarta. Jeśli karta powinna trafić do notatki będącej taką listą, nie zostanie dodana, a komunikat poda przyczynę.
- Brakujące notatki i foldery powstają w folderze kolekcji. Znaki niedozwolone w nazwach plików są pomijane.
- Różne zapisy i tłumaczenia rzadkości mają wspólną notatkę: *Rare Holo*, *Holo Rare* i niemieckie *Holografisch Selten* trafiają do *Holo Rare*. Nazwy setów są takie jak w tabeli, więc ten sam set w innym języku dostaje własną notatkę.
- Brak rzadkości lub setu zastępuje *Unsorted*. Karty ręczne nie mają rzadkości, więc przy sortowaniu według rzadkości trafiają do *Unsorted*.

Zmiana ustawienia dotyczy tylko nowych kart. Te, które już masz, przeniesie **Organize collection**.

### Porządkowanie kart, które już masz

**Organize collection** przenosi karty z notatek kolekcji do notatek wynikających z ustawienia. Jeśli wybrane jest *Open note*, okno zapyta, jak posortować karty tym razem.

Najpierw zobaczysz, ile kart zmieni miejsce oraz z której notatki do której trafią. Nic się nie zmieni, dopóki nie klikniesz przycisku **Move … cards**.

- Używane są tylko notatki kolekcji z folderu kolekcji. [Wishlisty i listy wymiany](lists.md) zostają nietknięte. Jeśli karta powinna trafić do notatki będącej taką listą, zostaje na swoim miejscu.
- Każdy wiersz zachowuje wariant, stan, ocenę, język, liczbę sztuk, cenę i miejsce. Jeśli taki sam wiersz jest już w docelowej notatce, liczby sztuk się sumują, cena pochodzi z przenoszonego wiersza, a miejsca z obu zostają. Egzemplarze w różnych językach mają nadal osobne wiersze.
- Rzadkość, której wtyczka jeszcze nie zna, jest sprawdzana w TCGdex w języku wiersza. Jeśli to się nie uda, karta trafia do *Unsorted*. Uruchom polecenie ponownie z internetem, aby ją posortować.
- Opróżnione notatki zostają, tak samo jak tekst poza tabelą.
- Karty są zapisywane w nowej notatce, zanim znikną ze starej. Jeśli Obsidian zamknie się w trakcie, część kart może być w obu notatkach, ale żadna nie zginie. Usuń wtedy nadmiarowe wiersze ze starej notatki, zanim uruchomisz polecenie ponownie. Inaczej zostaną policzone podwójnie.

Na koniec okno pokazuje liczbę kart w kolekcji przed zmianą i po niej oraz notatki, których nie udało się zapisać.

## Języki

TCGdex ma dane w 16 językach: `en`, `fr`, `de`, `es`, `it`, `pt`, `pt-br`, `nl`, `pl`, `ru`, `ja`, `ko`, `zh-cn`, `zh-tw`, `id`, `th`. Dostępność kart, obrazków i cen zależy od języka, a najpełniejsze są dane angielskie.

Jak wybrać język przy dodawaniu:

- **Okno wyszukiwania**: lista **Language**.
- **Dodawanie listą**: kod języka na końcu wiersza, np. `sv7 055 JA`. Wiersze bez kodu używają *Preferred language*.

Wydania azjatyckie mają własne sety i id. Różnią się od angielskich, nawet gdy kod wygląda podobnie: japoński `SV7` to *Stellar Miracle*, a angielski `sv07` to *Stellar Crown*. Japoński `SV10` i angielski `sv10` to też różne sety. Zawsze dodawaj kartę w języku, w którym została wydrukowana.

Linki do Cardmarket powstają z angielskiej wersji karty, bo Cardmarket używa angielskich nazw. Dla kart istniejących tylko po japońsku lub w innym języku wtyczka linkuje do wyszukiwania angielskiej nazwy Pokémona. Jeśli nie da się jej ustalić, np. dla niektórych japońskich kart trenerów, linku nie ma.
