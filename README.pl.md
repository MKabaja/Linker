# Linker

> 🇬🇧 English version: [README.md](README.md)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Tests](https://img.shields.io/badge/tests-389%20passing-brightgreen)](#testy)

Aplikacja magazynowa dla sklepu internetowego: kierujesz telefon na paczkę zwrotną, a ona znajduje zamówienie, nawet gdy na etykiecie nie ma jego numeru. · [Wypróbuj na żywo ↓](#demo-na-żywo)

---

## Demo na żywo

| Co                     | Adres                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------ |
| Aplikacja              | [linker-demo.duckdns.org](https://linker-demo.duckdns.org)                           |
| Etykiety do skanowania | [linker-demo.duckdns.org/demo/labels](https://linker-demo.duckdns.org/demo/labels)   |

1. Otwórz aplikację na telefonie i zaloguj się kontem demo pokazanym na ekranie logowania.
2. Otwórz stronę z etykietami na ekranie komputera.
3. Uruchom skaner i skieruj telefon na etykietę.

Demo używa wygenerowanych zamówień i atrapy API BaseLinkera, bez danych prawdziwych klientów. Co noc wraca do stanu początkowego.

---

## O projekcie

Magazyn sklepu codziennie dostaje paczki zwrotne od wielu przewoźników (InPost, DPD, DHL, Orlen Paczka, Allegro One i inni). Każdą trzeba było ręcznie odszukać w BaseLinkerze, czyli systemie do obsługi zamówień, po numerze paczki, nazwisku albo telefonie.

Etykieta często w tym nie pomaga. Przewoźnik nakleja własną etykietę zwrotną z numerem, którego BaseLinker nie zna, a dane klienta są zamaskowane (`7320***83`, `m*** ka***`).

Linker zastępuje to szukanie. Telefon czyta z obrazu z aparatu kody kreskowe i tekst, a aplikacja składa te fragmenty w dopasowanie do lokalnego indeksu ostatnich zamówień. Pewne dopasowanie przyjmuje sama. Przy niepewnym pokazuje najwyżej trzech kandydatów z procentem zgodności i produktami, a decyduje pracownik.

Aplikacja działa produkcyjnie w magazynie sklepu, na osobnym, prywatnym wdrożeniu. Zawiera też przeglądarkę cennika hurtowni Primavera, z której korzysta sklep.

---

## Funkcje

- **Skaner zwrotów** w przeglądarce telefonu: kody kreskowe, OCR, celowanie dotknięciem, blokada wygaszania ekranu
- **Dopasowanie zamówień** po niepełnych i zamaskowanych danych, odporne na pomyłki OCR
- **Ręczny wpis**: numer paczki albo jego końcówka, numer zwrotu Allegro, telefon, imię i nazwisko
- **Lista i szczegóły zwrotów**: produkty, stan, ilości, notatki, korekty, historia zmian, eksport CSV
- **Statystyki skanów** i dziennik zdarzeń do poprawiania jakości dopasowań
- **Synchronizacja z BaseLinkerem** w tle: zamówienia, paczki i zwroty z marketplace'ów
- **Cennik hurtowni** z wyszukiwarką i zdjęciami produktów

---

## Stos technologiczny

- **Next.js 16** (App Router, React Compiler, typowane trasy), **React 19**
- **TypeScript** strict, **Zod** do danych z API, formularzy i zmiennych środowiskowych
- **PostgreSQL 18** + **Drizzle ORM**
- **Tailwind CSS 4**, **Base UI** + **shadcn/ui**, TanStack Table, Motion
- **Kody kreskowe**: `BarcodeDetector` z ponyfillem zxing-wasm, w Web Workerze
- **OCR**: usługa [RapidOCR](https://github.com/RapidAI/RapidOCR) w Pythonie (ONNX, offline), tesseract.js jako zapas
- **Testy i lint**: Vitest, Biome
- **CI/CD**: GitHub Actions, obrazy Dockera w GHCR

---

## Role

| Rola       | Uprawnienia                                                                          |
| ---------- | ------------------------------------------------------------------------------------ |
| `employee` | Skanuje i edytuje zwroty, oznacza korekty, eksportuje CSV, przegląda cennik          |
| `admin`    | Wszystko powyżej, a do tego widzi i oznacza zwroty płatności                         |

Nie ma publicznej rejestracji. Konta zakłada się komendą `npm run user:create`.

---

## Architektura

### Przepływ skanu

```
Aparat telefonu
  → kody kreskowe (Web Worker)
  → klatka JPEG → POST /api/returns/ocr → RapidOCR
  → tropy (numer paczki, telefon, nazwisko, kod pocztowy, ...)
  → głosowanie z wielu klatek
  → POST /api/returns/search → punktacja na indeksie zamówień
  → auto: zwrot zapisany | candidates: wybiera pracownik | none: ręczny wpis
```

### Przebieg żądania

```
app/ (strona, route handler) albo Server Action
  → schemat Zod (walidacja wejścia)
  → serwis (logika biznesowa)
  → repozytorium (baza, cache)
  → źródło + mapper (BaseLinker, Primavera, OCR)
```

Kod jest podzielony według funkcji (feature-first), a zależności idą w jedną stronę. Biome blokuje zakazane importy między warstwami, a `server-only` przerywa build, gdy kod serwera trafia do przeglądarki. Pełne reguły: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Dopasowanie zamówień

**Punktacja w bitach.** Trop pasujący do `m` z `N` zamówień w indeksie daje każdemu z nich `log2(N/m)` bitów. Rzadki numer paczki waży więc dużo, a popularny kod pocztowy bardzo mało.

**Wzorce z dziurami.** Zamaskowany telefon, rozmazana cyfra i remis między klatkami to ten sam przypadek: wzorzec ze znanymi znakami, alternatywami i dziurami. Typowe pomyłki OCR (5↔6, 3↔8) kosztują mniej niż inne różnice.

**Automatyczne przyjęcie** wymaga trzech rzeczy naraz: tylu bitów, żeby wskazać jedno zamówienie, co najmniej 3 bitów przewagi nad drugim i tropu identyfikującego (numer paczki, numer zamówienia albo większość numeru telefonu). Samo nazwisko lub kod pocztowy nigdy nie wystarczy.

Więcej szczegółów: [`docs/zwroty.md`](docs/zwroty.md).

---

## Struktura projektu

```
Linker/
├── src/
│   ├── app/                    # Routing i cienkie kontrolery
│   ├── features/
│   │   ├── auth/               # Logowanie, sesje, role
│   │   ├── demo/               # Samouczek, generowane zamówienia i etykiety
│   │   ├── products/           # Cennik hurtowni
│   │   └── returns/            # Skaner, dopasowanie, synchronizacja z BaseLinkerem
│   │       ├── components/     # UI
│   │       ├── model/          # Typy, schematy Zod, stałe
│   │       ├── server/         # Źródła, mappery, repozytoria, serwisy
│   │       └── utils/          # Czysta logika: tropy, punktacja, normalizacja
│   ├── database/               # Klient, schematy Drizzle, migracje
│   └── shared/                 # Komponenty, hooki i narzędzia bez wiedzy o featurach
├── ocr-service/                # Usługa RapidOCR (Python)
├── scripts/                    # Konta, synchronizacja, HTTPS w sieci lokalnej, demo
├── docs/                       # Architektura, moduł zwrotów, wygląd, wdrożenie demo
├── compose.yaml                # Baza deweloperska
└── compose.demo.yaml           # Publiczne demo
```

---

## Schemat bazy danych

Najważniejsze tabele i kolumny:

```mermaid
erDiagram
  users {
    int id PK
    varchar email "unique, lowercase"
    varchar password_hash "argon2id"
    enum role "employee|admin"
    int failed_login_count
    timestamptz locked_until "nullable"
    timestamptz deactivated_at "nullable"
  }

  sessions {
    varchar id PK "SHA-256 of the token"
    int user_id FK
    timestamptz expires_at
  }

  returns {
    int id PK
    bigint order_id "unique, BaseLinker order"
    varchar customer_name
    int received_by FK "nullable"
    enum matched_by "auto|manual-pick|manual-entry|imported"
    text note
    timestamptz correction_issued_at "nullable"
    timestamptz refund_issued_at "nullable"
    timestamptz deleted_at "soft delete"
  }

  return_items {
    int id PK
    int return_id FK
    varchar ean
    int quantity_ordered
    int quantity_received
    enum condition "accepted|damaged"
  }

  return_events {
    int id PK
    int return_id FK
    enum kind "created|updated|deleted|restored"
    jsonb snapshot
    int user_id FK "nullable"
  }

  scan_logs {
    int id PK
    uuid scan_id "unique"
    int user_id FK
    enum outcome "auto|manual-pick|manual-entry|not-found|aborted"
    int duration_ms
    jsonb traces
  }

  indexed_orders {
    bigint order_id PK
    varchar external_order_id
    varchar phone_digits "last 9 digits"
    varchar first_name_normalized
    varchar last_name_normalized
    varchar postcode
  }

  indexed_packages {
    int id PK
    bigint order_id FK
    varchar package_number
    varchar courier_code
  }

  indexed_order_items {
    bigint order_id PK, FK
    int position PK
    varchar ean
    int quantity
  }

  users ||--o{ sessions : "loguje się"
  users ||--o{ returns : "przyjmuje"
  users ||--o{ return_events : "zmienia"
  users ||--o{ scan_logs : "skanuje"
  returns ||--o{ return_items : "zawiera"
  returns ||--o{ return_events : "ma historię"
  indexed_orders ||--o{ indexed_packages : "wysłane w"
  indexed_orders ||--o{ indexed_order_items : "zawiera"
```

`returns.order_id` celowo nie ma klucza obcego: indeks trzyma tylko zamówienia z ostatnich 45 dni, a zwroty zostają. Na diagramie nie ma tabel `indexed_order_returns` (zwroty z marketplace'ów), `product_images` i `sync_state` (kursory synchronizacji).

---

## Uruchomienie

Najszybciej uruchomisz aplikację na danych demo. Nie potrzebujesz do tego tokenu BaseLinkera ani Primavery.

**Wymagania:** Node.js 22 LTS lub nowszy, PostgreSQL 18 (albo Docker). Opcjonalnie Python 3.12+ dla usługi OCR.

**1. Pobierz kod i zainstaluj zależności**

```bash
git clone https://github.com/MKabaja/Linker.git
cd Linker
npm ci
```

**2. Utwórz `.env.local`**

```bash
POSTGRES_USER=linker
POSTGRES_PASSWORD=wybierz-haslo
POSTGRES_DB=linker_demo
DATABASE_URL=postgresql://linker:wybierz-haslo@localhost:5432/linker_demo
BASELINKER_TOKEN=demo-token
BASELINKER_ENDPOINT=http://127.0.0.1:4010/connector.php
RETURNS_SYNC_ENABLED=true
SHOP_PROFILE=demo
DEMO_MODE=true
DEMO_USER_EMAIL=demo@linker.local
DEMO_USER_PASSWORD=wybierz-haslo-demo
```

**3. Uruchom bazę i utwórz tabele**

```bash
npm run db:up        # Docker; pomiń, jeśli masz własny PostgreSQL
npm run db:migrate
```

**4. Uruchom atrapę API BaseLinkera** i zostaw ją włączoną w osobnym terminalu

```bash
npm run demo:services
```

**5. Wgraj dane i uruchom aplikację**

```bash
npm run seed
npm run dev
```

> `npm run seed` czyści całą bazę. Odmawia pracy, jeśli nazwa bazy nie kończy się na `_demo` albo adres BaseLinkera nie jest lokalny.

Aplikacja działa pod `http://localhost:3000`, a etykiety do skanowania są pod `http://localhost:3000/demo/labels`.

**6. Usługa OCR (zalecana, przykład dla Windows)**

```powershell
cd ocr-service
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python server.py
```

Bez niej aplikacja używa tesseract.js, który jest wolniejszy i mniej dokładny. Szczegóły: [`ocr-service/README.md`](ocr-service/README.md).

**7. Skanowanie telefonem**

Przeglądarka w telefonie udostępnia aparat tylko przez HTTPS. Ta komenda uruchamia aplikację w sieci lokalnej z samopodpisanym certyfikatem, który raz akceptujesz na telefonie. Wymaga `openssl` (jest w Git for Windows).

```bash
npm run dev:lan      # https://<ip-komputera>:3443
```

---

## Praca na prawdziwych danych

Utwórz pustą bazę PostgreSQL, a potem:

```bash
npm run env:setup    # pyta o tokeny i dane bazy, zapisuje .env.local
npm run db:migrate
npm run user:create  # pierwsze konto
npm run start:lan    # buduje i uruchamia https://<ip-komputera>:3443
```

Synchronizacja zamówień startuje razem z serwerem i działa co 2 minuty. W Windows `scripts/start-linker.cmd` uruchamia usługę OCR i serwer jednym kliknięciem, a `start-linker.cmd build` wykonuje też migracje i przebudowuje aplikację.

Indeks zamówień da się odtworzyć z BaseLinkera, ale zwrotów, kont i historii skanów już nie, więc rób kopie bazy:

```bash
pg_dump -U linker -Fc linker -f linker.dump
pg_restore -U linker -d linker --clean linker.dump
```

Publiczne demo wdraża GitHub Actions po każdym pushu do `main`: sprawdzenie kodu, obrazy Dockera, aktualizacja na serwerze. Krok po kroku: [`docs/deploy-demo.md`](docs/deploy-demo.md).

---

## Zmienne środowiskowe

Wszystkie trafiają do `.env.local`, którego nie ma w repozytorium. Wzór: `.env.example`.

| Zmienna                                             | Opis                                                                              |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| `DATABASE_URL`                                      | Adres PostgreSQL. **Wymagana.**                                                   |
| `BASELINKER_TOKEN`                                  | Token API BaseLinkera. Pusty wyłącza integrację                                   |
| `BASELINKER_ENDPOINT`                               | Adres API BaseLinkera. Pusty oznacza prawdziwe API                                |
| `BASELINKER_PAUSE_MS`                               | Pauza między zapytaniami do BaseLinkera (domyślnie 1500, minimum 650)             |
| `BASELINKER_INVENTORY_ID`                           | Katalog BaseLinkera, z którego są zdjęcia produktów                               |
| `PRIMAVERA_TOKEN`                                   | Token cennika hurtowni                                                            |
| `PRIMAVERA_PRICELIST_URL`                           | Adres cennika. Pusty oznacza domyślny                                             |
| `RETURNS_SYNC_ENABLED`                              | `true` włącza synchronizację zamówień w tle                                       |
| `SYNC_SECRET`                                       | Sekret do `POST /api/returns/sync` (min. 32 znaki). Pusty blokuje endpoint        |
| `OCR_SERVICE_URL`                                   | Adres usługi OCR (domyślnie `http://127.0.0.1:3201`)                              |
| `RETURNS_EVENT_LOG`                                 | `false` wyłącza dziennik zdarzeń                                                  |
| `RETURNS_LOG_OCR_TEXT`                              | `false` pomija w dzienniku surowy tekst OCR                                       |
| `RETURNS_EVENT_LOG_DIR`                             | Katalog dziennika (domyślnie `logs/returns`)                                      |
| `SHOP_PROFILE`                                      | Dane sklepu pomijane na etykietach: `kozacka` (domyślnie) albo `demo`             |
| `DEMO_MODE`                                         | `true` pokazuje konto demo, samouczek i `/demo/labels`                            |
| `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`             | Konto demo. Hasło widać publicznie na ekranie logowania                           |
| `DEMO_SERVICES_PORT`                                | Port atrapy API BaseLinkera (domyślnie 4010)                                      |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Tylko dla bazy w Dockerze                                                         |

---

## Skrypty

| Komenda                             | Opis                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run dev` / `npm run dev:lan`   | Serwer deweloperski (lokalnie / HTTPS w sieci)                                           |
| `npm run build`                     | Build produkcyjny                                                                        |
| `npm start` / `npm run start:lan`   | Serwer produkcyjny (lokalnie / HTTPS w sieci, najpierw buduje)                           |
| `npm run env:setup`                 | Tworzy `.env.local` dla produkcji (interaktywnie)                                        |
| `npm run db:up` / `npm run db:down` | Uruchamia / zatrzymuje bazę w Dockerze                                                   |
| `npm run db:migrate`                | Wykonuje migracje bazy                                                                   |
| `npm run db:generate`               | Generuje migrację po zmianie schematu                                                    |
| `npm run user:create`               | Tworzy konto (interaktywnie)                                                             |
| `npm run returns:sync`              | Jednorazowa synchronizacja zamówień z BaseLinkerem                                       |
| `npm run returns:backfill`          | Uzupełnia brakujące dane klienta i numery w starszych zwrotach. Można powtarzać          |
| `npm run cert:lan`                  | Wymusza nowy certyfikat HTTPS dla sieci lokalnej                                         |
| `npm run demo:services`             | Demo: atrapa API BaseLinkera                                                             |
| `npm run seed`                      | Demo: czyści bazę `*_demo` i wgrywa przykładowe dane                                     |
| `npm run demo:labels`               | Demo: zapisuje etykiety do `.demo/demo-labels.html`                                      |
| `npm run lint` / `npm run lint:fix` | Biome: sprawdzenie / sprawdzenie z poprawkami                                            |
| `npm run format`                    | Biome: samo formatowanie                                                                 |
| `npm run typecheck`                 | Sprawdzenie typów                                                                        |
| `npm test`                          | Testy jednostkowe                                                                        |
| `npm run bench`                     | Pomiar czasu punktacji (uruchamiany ręcznie)                                             |

---

## API

Strony korzystają z Server Components i Server Actions. Route handlery są tylko tam, gdzie to nie wystarcza: przy przesyłaniu plików binarnych, przerywanych żądaniach, pobieraniu plików i wywołaniach z zewnątrz.

| Metoda | Ścieżka                            | Dostęp        | Opis                                                    |
| ------ | ---------------------------------- | ------------- | ------------------------------------------------------- |
| POST   | `/api/returns/ocr`                 | Sesja         | Klatka JPEG (maks. 3 MB) → rozpoznane linie tekstu      |
| POST   | `/api/returns/search`              | Sesja         | Tropy → pasujące zamówienie albo kandydaci              |
| POST   | `/api/returns/events`              | Sesja         | Paczka zdarzeń skanera do dziennika                     |
| GET    | `/api/returns/export?date=`        | Sesja         | Zwroty z wybranego dnia (`RRRR-MM-DD`) jako CSV         |
| POST   | `/api/returns/sync`                | Sekret Bearer | Uruchamia synchronizację, np. z zewnętrznego crona      |

---

## Decyzje techniczne

**OCR na serwerze, nie w telefonie**
Na etykiecie zwrotnej oryginalny numer paczki bywa tylko małym drukiem, więc większość pracy wykonuje OCR. Przeglądarka w telefonie nie udźwignie dość dobrego modelu, a RapidOCR czyta długie numery znacznie lepiej niż tesseract. Telefon wysyła kolejną klatkę dopiero po odpowiedzi na poprzednią, a serwer trzyma w kolejce tylko najnowszą klatkę z danego skanu.

**Lokalny indeks zamówień**
BaseLinker nie szuka po numerze paczki, nazwisku ani kodzie pocztowym, a limit to 100 zapytań na minutę. Linker synchronizuje więc zamówienia z ostatnich 45 dni do PostgreSQL i punktuje je w pamięci. Skan nie czeka na BaseLinkera, poza rzadkim przypadkiem dokładnego numeru zamówienia, którego nie ma w indeksie.

**Sesje w bazie zamiast JWT**
JWT jest ważny aż do wygaśnięcia. Sesję w bazie można unieważnić od razu, co ma znaczenie przy wylogowaniu i dezaktywacji konta. Sesja trwa 30 dni, żeby telefon w magazynie nie prosił ciągle o hasło.

**Route handlery dla skanera**
OCR i wyszukiwanie działają równolegle, a nieaktualne żądania są przerywane. Server Actions wykonują się po kolei i nie da się ich przerwać, dlatego skaner używa route handlerów z `AbortController`.

**Kody kreskowe i OCR zamiast modelu AI**
W teście na 10 prawdziwych etykietach kody kreskowe odczytały się na każdej, a OCR poradził sobie z jedynym typem etykiety, na którym kod prowadzi donikąd. Model AI okazał się niepotrzebny.

**Jeden kod dla produkcji i demo**
Demo to ta sama aplikacja z innymi zmiennymi środowiskowymi. Atrapą jest tylko API BaseLinkera, więc synchronizacja, dopasowanie i OCR działają dokładnie tak jak na produkcji.

---

## Bezpieczeństwo

- **Hasła**: argon2id. Nieznany e-mail, złe hasło i zablokowane konto dają tę samą odpowiedź, a sprawdzanie z atrapą hasha wyrównuje czas
- **Limity logowania**: 10 nieudanych prób blokuje konto na 15 minut, a z jednego IP można próbować 20 razy na 15 minut
- **Sesje**: ciasteczko `httpOnly`, `Secure`, `SameSite=Lax`; w bazie jest tylko hash SHA-256 tokenu
- **Uprawnienia**: sprawdzane na serwerze w każdej stronie, Server Action i route handlerze wymagającym sesji, a nie tylko ukrywane w UI
- **Integracja tylko do odczytu**: klient BaseLinkera przepuszcza wyłącznie metody `get*`, więc Linker nie zmieni zamówień w sklepie
- **Dane wejściowe**: walidowane przez Zod, z limitem rozmiaru żądania
- **Dane klientów**: indeks zamówień trzyma tylko znormalizowane pola potrzebne do dopasowania, a dziennik zdarzeń jest usuwany po 30 dniach

---

## Znane ograniczenia

- **Jedna instancja**: indeks zamówień, kolejka BaseLinkera i limit logowań na IP są w pamięci procesu. Kilka instancji wymagałoby wspólnego stanu
- **Okno 45 dni**: zwrot starszego zamówienia da się znaleźć tylko po dokładnym numerze zamówienia albo numerze z marketplace'u
- **Reverse proxy**: limit na IP ufa nagłówkowi `X-Forwarded-For`, więc proxy musi go nadpisywać
- **Demo**: cennik hurtowni wymaga prawdziwego tokenu, więc nie jest tam dostępny

---

## Planowane

- **Lista zakupowa**: zebranie produktów brakujących w otwartych zamówieniach i sprawdzenie ich dostępności w hurtowni
- **Ekran zarządzania użytkownikami** zamiast skryptu w terminalu

---

## Testy

```bash
npm test
```

389 testów jednostkowych w 54 plikach. Obejmują reguły biznesowe i bezpieczeństwa w czystych funkcjach: wyciąganie tropów z tekstu OCR, normalizację telefonów i nazwisk, punktację, decyzję o automatycznym przyjęciu i limity logowania. Renderowania i konfiguracji celowo nie testujemy.

GitHub Actions uruchamia lint, sprawdzenie typów i testy przed każdym wdrożeniem demo.
