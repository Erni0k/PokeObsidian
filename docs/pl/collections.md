# Kolekcje Pokémonów i ilustratorów

[English](../collections.md) · **Polski**

Zobacz wszystkie karty jednego Pokémona lub ilustratora ze wszystkich setów: te, które masz, i te, których brakuje.

<picture><source media="(prefers-color-scheme: dark)" srcset="../images/collection-dark.webp"><img src="../images/collection-light.webp" alt="Wszystkie karty Dragapulta według setów, z wyszarzonymi brakującymi" width="620"></picture>

## Tworzenie notatki

Uruchom **Show Pokémon or illustrator collection**, wpisz nazwę i wybierz jedną z podpowiedzi. Potem wybierz język i kliknij **Open**. Wtyczka utworzy w `Pokemon/Collections/` notatkę z blokiem kolekcji. Możesz go też wpisać samodzielnie:

````markdown
```pokemon-collect
pokemon: Pikachu
```
````

````markdown
```pokemon-collect
illustrator: Mitsuhiro Arita
```
````

## Opcje

| Opcja | Wartości | Domyślnie |
| --- | --- | --- |
| `pokemon` | Nazwa (`Pikachu`) lub numer Pokédexu (`25`). Angielskie nazwy działają w każdym języku | brak |
| `illustrator` | Nazwisko zapisane tak jak w TCGdex; wielkość liter nie ma znaczenia | brak |
| `lang` | Język listy kart i cen z TCGdex | Preferred language |
| `mode` | `cards` lub `master`: lista pokazywana jako pierwsza | `cards` |
| `languages` | Które karty z tabel liczą się jako posiadane, według kolumny Lang: lista, np. `en, fr`, albo `any` | Język bloku |

Blok wymaga opcji `pokemon` albo `illustrator`.

## Które karty są na liście

- **Pokémony** są wyszukiwane po numerze Pokédexu, więc lista ma wszystkie karty danego Pokémona, niezależnie od nazwy. W kolekcji Pikachu są *Pikachu V*, *Surfing Pikachu* i tag team *Pikachu & Zekrom GX*. Mega Charizard i Charizard ex mają ten sam numer, więc są w jednej kolekcji.
- Jeśli nazwa pasuje do kilku Pokémonów, wtyczka wybiera tego, który nazywa się dokładnie tak: `Mew` to nie Mewtwo. Gdy takiego nie ma, jak przy `Nidoran`, blok podaje nazwy, których możesz użyć.
- **Ilustratorzy** są dopasowywani po pełnym nazwisku. Przy niektórych kartach TCGdex nie podaje ilustratora i takie karty są pomijane.
- Karty z Pokémon TCG Pocket są pomijane, bo istnieją tylko w aplikacji.
- Na liście nie ma kart, których TCGdex jeszcze nie ma albo które nie mają tam numeru Pokédexu.

## Cards i Master

- **Cards**: każda karta liczy się raz. Jest zaliczona, jeśli masz ją w **dowolnym** wariancie.
- **Master**: liczy się każdy wariant każdej karty (normal, reverse holo, holo, ze stemplem …).

Karty są liczone tak samo jak w bloku [ukończenia setu](set-completion.md). Blok pokazuje pasek postępu dla obu trybów, a przyciski **Cards** i **Master** wybierają, co jest na liście.

## Lista

Karty są podzielone na sety, od najnowszego do najstarszego, z liczbą posiadanych w każdym. **All**, **Missing** i **Owned** pokazują wszystkie, brakujące lub posiadane karty. Długie listy rysują się stopniowo podczas przewijania.

- **Posiadane karty** pokazują Twoje warianty, liczbę sztuk i cenę z tabel. Kliknij obrazek, aby zobaczyć [historię ceny](prices.md#historia-cen).
- **Brakujące karty** są wyszarzone. **Add to wishlist** dodaje jedną sztukę do [wishlisty](lists.md) w pokazanym wariancie, a jeśli kafelek go nie podaje, w domyślnym, zwykle normal. Gdy masz kilka wishlist, wybierasz jedną, a gdy nie masz żadnej, powstaje nowa. Karty, które są już na wishliście, mają o tym informację.

Gdy zmienisz coś w notatkach, blok sam odczyta z nich posiadane karty na nowo.

## Ceny brakujących kart

Sama lista wymaga najwyżej trzech zapytań, ale ceny TCGdex podaje tylko dla jednej karty naraz. Dlatego blok nie sprawdza ich sam i nie pokazuje kosztu, dopóki nie klikniesz **Load prices**. Dla popularnego Pokémona to ponad 200 zapytań. Widać postęp, a **Stop** zachowuje ceny wczytane do tej pory.

**Koszt ukończenia** to suma cen brakujących kart w najtańszych wariantach, a w trybie master suma cen brakujących wariantów. Karty bez znanej ceny są podane osobno. W trybie master może brakować czegoś przy większej liczbie kart, więc cen do wczytania bywa więcej.

## Bez internetu

Lista kart jest w pamięci podręcznej jak inne dane z TCGdex, więc otwarta wcześniej kolekcja działa też bez internetu. Tak samo wczytane ceny: kliknij ponownie **Load prices**, aby je pokazać.
