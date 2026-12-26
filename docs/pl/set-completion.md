# Ukończenie setu

[English](../set-completion.md) · **Polski**

Sprawdź, ile brakuje Ci do ukończenia setu, zarówno zwykłego, jak i pełnego master setu. Zobaczysz brakujące karty i koszt ich zdobycia.

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/set-dark.webp"><img src="../images/set-light.webp" alt="Set 151 z paskami postępu i listą brakujących kart" width="620"></picture>

## Tworzenie notatki setu

Uruchom **Show set completion**, wpisz kod lub id setu (np. `DRI`, `sv10`), wybierz język i kliknij **Open**. Wtyczka utworzy w `Pokemon/Sets/` notatkę z blokiem setu. Możesz go też wpisać samodzielnie:

````markdown
```pokemon-set
DRI
```
````

## Opcje

W pierwszym wierszu podaj set, a pod nim opcjonalnie wiersze `klucz: wartość`:

````markdown
```pokemon-set
set: DRI
lang: fr
mode: master
languages: en, fr
```
````

| Opcja | Wartości | Domyślnie |
| --- | --- | --- |
| `set` (lub pierwszy wiersz) | Kod setu (`DRI`, także z innych języków, np. `RVD`) lub id setu z TCGdex (`sv10`) | wymagane |
| `lang` | Język listy kart i cen z TCGdex | Preferred language |
| `mode` | `regular` lub `master`: lista pokazywana jako pierwsza | `regular` |
| `languages` | Które karty z tabel liczą się jako posiadane, według kolumny Lang: lista, np. `en, fr`, albo `any` | Język bloku |

Wiersze zaczynające się od `#` są pomijane.

## Zwykły set i master set

- **Regular set**: wszystkie karty do numeru nadrukowanego jako wielkość setu, np. 1–182. Karta jest zaliczona, jeśli masz ją w **dowolnym** wariancie. Secret rare i inne karty z wyższym numerem nie należą do zwykłego setu.
- **Master set**: każdy wariant każdej karty w secie (normal, reverse holo, holo, ze stemplem …), razem z secret rare.

Blok pokazuje pasek postępu dla obu, a dla wybranego trybu także:

- **brakujące karty** (lub warianty) z obrazkiem, numerem, wariantem i ceną;
- **koszt ukończenia**, czyli sumę cen brakujących pozycji. W trybie zwykłym liczy się najtańszy wariant każdej karty. Pozycje bez znanej ceny są podane osobno.

Listy przełączasz przyciskami **Regular** i **Master**.

## Wczytywanie i odświeżanie

Lista setu wymaga danych każdej karty, więc pierwsze wczytanie chwilę trwa i pokazuje pasek postępu. Wynik zapisuje się w `set-completion.json`, dzięki czemu później blok otwiera się od razu, także bez internetu.

Posiadane karty są odczytywane z tabel przy każdym wyświetleniu notatki, więc nowo dodane widać od razu. **Refresh prices** wczytuje set z TCGdex od nowa, aby pokazać aktualne ceny brakujących kart i koszt ukończenia. Nie zmienia cen w Twoich tabelach. Do tego służy **Update prices** na [dashboardzie](dashboard.md#przyciski). Blok informuje też, gdy jego ceny są nieaktualne lub w innej walucie niż wybrane źródło cen.

Jeśli części kart nie udało się wczytać, blok o tym informuje i zgaduje ich warianty. Kliknij **Refresh prices**, aby spróbować ponownie.
