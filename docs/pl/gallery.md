# Galeria i segregator

[English](../gallery.md) · **Polski**

Pokaż karty jako obrazki w dowolnej notatce: w siatce dopasowanej do szerokości albo na stronach segregatora 3×3.

## Podstawy

````markdown
```pokemon-gallery
```
````

Bez opcji galeria pokazuje karty z **notatki, w której jest**, w siatce, ułożone według setu i numeru. Nagłówek podaje liczbę kart i ich łączną wartość. Galeria odświeża się sama, gdy karty się zmienią.

W nagłówku są dwa przyciski:

- **Update prices** pobiera aktualne ceny pokazanych kart. Przy `source: this` są to karty z tej notatki. Przy `source: folder` aktualizuje wszystkie notatki kolekcji, tak jak *Update all collection prices*.
- **Refresh** rysuje galerię od nowa z cen zapisanych już w notatkach, bez łączenia się z siecią.

Każdy kafelek ma obrazek karty, oznaczenie ×N przy kilku sztukach i cenę (nieaktualne są wyróżnione), a kliknięcie prowadzi do strony karty na Cardmarket.

## Opcje

Dodaj wiersze `klucz: wartość`:

````markdown
```pokemon-gallery
source: folder
layout: binder
sort: price
size: 150
```
````

| Opcja | Wartości | Domyślnie |
| --- | --- | --- |
| `source` | `this`: karty z tej notatki; `folder`: wszystkie notatki z folderu kolekcji | `this` |
| `layout` | `grid` (siatka) lub `binder` (strony 3×3 z przyciskami Prev i Next) | `grid` |
| `sort` | `number` (set, potem numer), `price` (od najdroższych) lub `name` | `number` |
| `size` | Szerokość kafelka w pikselach, 60–400 | `120` |
| `set` | Tylko karty z tego setu: kod (`DRI`) lub id (`sv10`) | brak |
| `lang` | Język, w którym wtyczka szuka setu i go wczytuje; karty w innym języku mają jego oznaczenie | Preferred language |

## Segregator dla całego setu

Połącz `set` z `layout: binder`, aby zobaczyć cały set w kolejności numerów, z posiadanymi kartami i **wyszarzonymi miejscami tych, których brakuje**:

````markdown
```pokemon-gallery
source: folder
set: DRI
layout: binder
```
````

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/binder-dark.webp"><img src="../images/binder-light.webp" alt="Strona segregatora z setem 151 i wyszarzonymi brakującymi kartami" width="480"></picture>

Nagłówek pokazuje, ile kart z setu masz. Lista kart jest wspólna z [ukończeniem setu](set-completion.md), więc wczytuje się raz, a potem jest w pamięci podręcznej.
