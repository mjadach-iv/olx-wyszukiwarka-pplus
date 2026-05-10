# olx-finder

Wyszukuje ogłoszenia na OLX.pl po słowach kluczowych i zakresie cen, filtruje po tytule i zapisuje wyniki jako JSON i HTML.

Korzysta z publicznego API listingów OLX (`/api/v1/offers/`) — bez parsowania HTML, dzięki czemu otrzymujemy czyste zdjęcia, sformatowane daty, miasto + dzielnicę i pełną paginację w kilku zapytaniach.

## Użycie

```
node src/index.js --keywords macbook --min 1500 --max 4500 \
  --exclude i3 i5 i7 i9 8 intel 250 256 500 512 12 13 15 2019 2018 2017 2016 2015 touch touchbar radeon amd A1398 A1466 A1707 A1990 A2337 13.3 13,3 Air13 M1 \
  --exclude-all air,13 air,2020 air,M1 \
  --exclude-strict "16::16 GB::16/\w+" \
  --description
```

### Flagi

| Flaga | Typ | Opis |
|-------|-----|------|
| `--keywords` | string (wymagane) | Zapytanie wysyłane do OLX, np. `macbook` lub `"thinkpad x1"`. Każdy token (oddzielony spacją) musi też pojawić się w tytule oferty — patrz *Sprawdzanie tytułu* niżej. |
| `--min` | number (wymagane) | Minimalna cena w PLN. |
| `--max` | number (wymagane) | Maksymalna cena w PLN. |
| `--exclude` | array | Odrzuć ofertę, jeśli jej tytuł zawiera KTÓRYKOLWIEK z podanych ciągów (bez rozróżniania wielkości liter). |
| `--exclude-all` | array | Odrzuć ofertę tylko wtedy, gdy tytuł zawiera WSZYSTKIE terminy z grupy oddzielonej przecinkami. Można podać wiele grup, np. `--exclude-all air,13 pro,14`. |
| `--exclude-strict` | array | Odrzuć po keyword, ale zachowaj ofertę, jeśli tytuł pasuje do dowolnego z regexów-wyjątków (rozdzielonych `::`). Format: `keyword::regex::regex…`. Przykład: `--exclude-strict "16::16 GB::16/\w+"` odrzuci „iPhone 16", ale zachowa „RAM 16 GB" i „rocznik 16/2028". |
| `--description` | array | Włącza fazę sprawdzania opisu i metadanych ofert (chipów typu „Wielkość dysku: 256GB"), które przeszły filtry tytułowe. Po włączeniu wszystkie cztery zestawy terminów — `--exclude`, `--exclude-all`, `--exclude-strict` i własne wartości `--description` — są dopasowywane do opisu, a jeśli tam nie trafią, do metadanych (case-insensitive, te same reguły whole-token co dla tytułu). Sama obecność flagi (nawet bez wartości) wystarczy, by uruchomić fazę. Trafienia w metadanych mają w `droppedBecause` prefiks `meta:` zamiast `description:`. |
| `--out` | string | Ścieżka pliku JSON. Domyślnie `results.json`. Plik HTML zapisywany jest pod tą samą ścieżką z rozszerzeniem `.html`. |

## Wynik

Powstają dwa pliki obok siebie:

- **`results.json`** — obiekt `{ "included": [...], "excludedByDescription": [...], "excluded": [...] }`. Odrzucone oferty mają dodatkowe pole `droppedBecause` z powodem (np. `8`, `air+13`, `strict:16`, `description:uszkodzony`, `title-missing:macbook`).
- **`results.html`** — przeglądalna lista kart w stylu wyników wyszukiwania OLX (miniatura, tytuł, miasto + data, cena, etykieta „do negocjacji"). Sekcje w kolejności: **Included** (zachowane), **Excluded based on description** (odrzucone na podstawie opisu — pokazywana tylko gdy `--description` coś odrzuci) i **Excluded** (odrzucone na podstawie tytułu). Karty odrzucone są przygaszone i mają etykietę z powodem odrzucenia. Każda karta linkuje do oryginalnej oferty na OLX.

Można zmienić nazwę bazową przez `--out my-search.json` — plik HTML stanie się wtedy `my-search.html`.

### Każda oferta zawiera

```json
{
  "id":         "1070904253",
  "title":      "MacBook 13 PRO Perfekcyjny stan od seniora, bateria 44 cykle",
  "url":        "https://www.olx.pl/d/oferta/.../CID99-ID1atp7f.html",
  "price":      3100,
  "negocjacja": false,
  "imageUrl":   "https://ireland.apollo.olxcdn.com:443/v1/files/.../image;s=360x270",
  "city":       "Wrocław, Fabryczna",
  "dateAdded":  "03 maja 2026",
  "description":"Sprzedam MacBooka..."
}
```

`dateAdded` jest sformatowane po polsku — `Dzisiaj o HH:MM` dla dzisiejszych ogłoszeń, w przeciwnym razie `DD <miesiąc-dopełniacz> RRRR` (np. `03 maja 2026`).

## Przebieg

Co dzieje się z każdą ofertą zwróconą przez API, w kolejności:

1. **Mapowanie** — odpowiedź API jest sprowadzana do powyższej struktury (pierwsze zdjęcie w 360×270, `miasto, dzielnica`, sformatowana data, cena wyciągana z `params`).
2. **Deduplikacja po `id` z OLX** — obsługuje przypadek, gdy ta sama oferta jest zwracana zarówno jako promowana, jak i organiczna.
3. **Tytuł musi zawierać `--keywords`** — API OLX dopasowuje też po opisie, więc odrzucamy oferty, których tytuł nie zawiera każdego z tokenów słów kluczowych. W podsumowaniu raportowane jako `title-mismatch`.
4. **`--exclude` (LUB)** — odrzuć po dowolnym pasującym terminie.
5. **`--exclude-all` (I, w obrębie grupy)** — odrzuć tylko wtedy, gdy każdy termin w grupie pasuje.
6. **`--exclude-strict` (LUB z wyjątkami)** — odrzuć po keyword, ale zachowaj jeśli pasuje którykolwiek regex-wyjątek.
7. **`--description`** — sprawdź opisy ofert, które przeszły filtry tytułowe; odrzuć po dowolnym pasującym terminie. Trafiają do `excludedByDescription`.
8. **Sortuj po cenie rosnąco** — oferty bez ceny trafiają na koniec.
9. **Zapisz** `results.json` i `results.html`.

## Podsumowanie uruchomienia

```
offset 0 (+52) / 122
offset 52 (+50) / 122
offset 102 (+20) / 122
Found 120, kept 58, dropped 62 (12 title-mismatch, 3 description)
Wrote results.json
Wrote results.html
```
