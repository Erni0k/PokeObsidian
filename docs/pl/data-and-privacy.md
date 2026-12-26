# Dane, sieć i prywatność

[English](../data-and-privacy.md) · **Polski**

## Gdzie są Twoje dane

| Dane | Gdzie | Czy można je odtworzyć? |
| --- | --- | --- |
| **Kolekcja**: karty, warianty, stany, liczby sztuk, ceny i miejsca | Tabele Markdown w notatkach | To *jedyne* źródło tych danych, więc rób ich kopię jak każdej notatki |
| Ustawienia | `.obsidian/plugins/pokemon-collection/data.json` | Trzeba ustawić ponownie |
| Dane kart: obrazki, rzadkość, ceny rynkowe, linki do Cardmarket | `meta.json` w folderze wtyczki | Tak, przez aktualizację cen |
| Historia cen i zapisane wartości kolekcji | `price-history.json` w folderze wtyczki | Nie, historia powstaje z czasem |
| Zapisane odpowiedzi TCGdex | `cache.json` w folderze wtyczki | Tak, automatycznie |
| Indeks setów: nazwy i kody w różnych językach | `sets-index.json` w folderze wtyczki | Tak, poleceniem *Rebuild Pokémon set index* |
| Dane ukończenia setów | `set-completion.json` w folderze wtyczki | Tak, przyciskiem *Refresh prices* w bloku setu |

Folder wtyczki jest w folderze konfiguracji vaulta, domyślnie `.obsidian`.

Aby zachować historię cen na innym urządzeniu, dołącz `price-history.json` do synchronizacji lub kopii zapasowej. Resztę można odtworzyć.

## Zapytania sieciowe

Wtyczka działa bez internetu na zapisanych danych, a gdy potrzebuje nowych, łączy się z tymi serwisami:

| Adres | Do czego służy | Kiedy |
| --- | --- | --- |
| `api.tcgdex.net` | Dane kart, setów i cen | Wyszukiwanie i dodawanie kart, aktualizacja cen, wczytywanie setów, pokazywanie kart Pokémona lub ilustratora i podpowiadanie ich nazw, wyświetlanie i edycja talii, szukanie kart na wymianę, gdy masz talie, oraz porządkowanie kart o nieznanej jeszcze rzadkości |
| `assets.tcgdex.net` | Obrazki kart i symbole setów | Gdy obrazki są wyświetlane |

Wszystkie zapytania tylko odczytują dane. Zawierają wyłącznie to, czego szukasz: id karty, id setu, numer Pokédexu, ilustratora, wyszukiwany tekst lub język. Korzystają z wbudowanego w Obsidiana API sieciowego.

Linki do **cardmarket.com** są zapisywane w tabelach i otwierają się tylko po kliknięciu. Wtyczka nie łączy się z Cardmarket ani TCGplayer. Ich ceny pochodzą z TCGdex.

## Czego wtyczka nie zbiera

- Nie ma analityki ani telemetrii.
- Nie ma konta, logowania ani klucza API.
- Nie ma reklam.
- Nie wysyła niczego o Twoim vaulcie, notatkach ani kolekcji.

## Serwisy zewnętrzne

Dane i obrazki kart udostępnia [TCGdex](https://tcgdex.dev/), darmowy projekt open source. Jego warunki i informacje o prywatności znajdziesz na stronie projektu. Ceny rynkowe TCGdex publikuje na podstawie danych z Cardmarket i TCGplayer.
