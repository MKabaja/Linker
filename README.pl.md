# Linker

> 🇬🇧 English version: [README.md](README.md)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Tests](https://img.shields.io/badge/tests-345%20passing-brightgreen)](#testy)

Wewnętrzna aplikacja magazynowa sklepu internetowego: przyjmowanie zwrotów skanerem w telefonie i podgląd produktów hurtowni, zintegrowana z BaseLinkerem.

---

## O projekcie

Magazyn sklepu dostaje codziennie paczki zwrotne od wielu przewoźników (InPost, DPD, DHL, Orlen Paczka, Allegro One i inni). Dotąd każdy zwrot trzeba było ręcznie odszukać w BaseLinkerze po numerze paczki, nazwisku albo telefonie z etykiety, a etykiety zwrotne często nie zawierają numeru zamówienia.

Linker zastępuje to wyszukiwanie. Pracownik kieruje aparat telefonu na etykietę, a aplikacja:

- czyta kody kreskowe i tekst etykiety (OCR),
- wyciąga z nich tropy: numery paczek, numery zwrotów Allegro, telefony (także zagraniczne), kody pocztowe, imiona i nazwiska,
- dopasowuje zamówienie po lokalnym indeksie zamówień z BaseLinkera i ocenia pewność dopasowania,
- przy pewnym dopasowaniu przyjmuje zwrot automatycznie, a przy niepewnym pokazuje kandydatów z procentem zgodności i listą produktów do sprawdzenia.

Słabe tropy, np. sam kod pocztowy, nigdy nie dają automatycznego dopasowania. Pracownik zawsze dostaje wtedy ostrzeżenie i decyduje sam.

Druga część aplikacji to podgląd cennika hurtowni (Primavera) z wyszukiwarką i zdjęciami produktów.

---

## Funkcje

- **Skaner zwrotów** w przeglądarce telefonu: kody kreskowe (`BarcodeDetector` / zxing-wasm w Web Workerze), OCR przez lokalną usługę RapidOCR z zapasowym tesseract.js, celowanie dotknięciem, blokada wygaszania ekranu.
- **Dopasowanie zamówień** na podstawie punktacji w bitach: każdy trop ma wagę zależną od tego, jak rzadki jest w indeksie; automatyczne przyjęcie wymaga tropu identyfikującego i wyraźnej przewagi.
- **Ręczny wpis**: numer paczki albo jego końcówka, numer zwrotu Allegro `A00…`, telefon, imię i nazwisko.
- **Lista zwrotów, szczegóły i statystyki**: produkty, stan, korekty, nawigacja między zwrotami, eksport.
- **Synchronizacja z BaseLinkerem** w tle: zamówienia, paczki i moduł zwrotów, z kolejką zapytań, która szanuje limity API.
- **Dziennik zdarzeń** (JSONL) i zapisywanie klatki etykiety przy nieudanych skanach, do analizy jakości dopasowań.
- **Logowanie** z rolami (pracownik, administrator), sesje w bazie, hasła w argon2.

---

## Stos technologiczny

- **Next.js 16** (App Router, React Compiler, typowane trasy), **React 19**
- **TypeScript** w trybie strict, **Zod** do walidacji danych z API i formularzy
- **PostgreSQL 18** + **Drizzle ORM**
- **Tailwind CSS 4**, **base-ui** + **shadcn/ui**, TanStack Table, motion
- **OCR**: usługa w Pythonie z [RapidOCR](https://github.com/RapidAI/RapidOCR) (modele ONNX, offline) i tesseract.js jako zapas
- **Testy**: Vitest · **Lint i formatowanie**: Biome

---

## Architektura

Kod jest podzielony na funkcje (feature-first). Szczegółowe reguły są w [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```
src/
├── app/                    # Cienkie kontrolery: walidacja wejścia, jedno wywołanie serwisu, render
├── features/
│   ├── auth/               # Logowanie, sesje, role
│   ├── products/           # Cennik Primavery
│   ├── returns/            # Zwroty: skaner, dopasowanie, synchronizacja z BaseLinkerem
│   │   ├── components/     # UI (skaner, lista, szczegóły)
│   │   ├── model/          # Typy, schematy Zod, stałe
│   │   ├── server/         # sources/ → repositories/ → services/ (tylko serwer)
│   │   └── utils/          # Czysta logika: tropy, punktacja, normalizacja (testowana)
│   └── app-sidebar/
├── database/               # Klient, schematy Drizzle, migracje
└── shared/                 # Komponenty, hooki i narzędzia bez wiedzy o featurach
ocr-service/                # Usługa RapidOCR (Python, tylko 127.0.0.1)
scripts/                    # Konta, synchronizacja, certyfikat LAN, serwer HTTPS, start produkcji
```

Przepływ skanu:

```
Telefon (aparat) → kody kreskowe w Web Workerze
                 → klatka JPEG → /api/returns/ocr → RapidOCR (127.0.0.1:3201)
Tekst + kody → tropy → indeks zamówień (PostgreSQL) → punktacja → zwrot albo kandydaci
```

---

## Wymagania

- **Windows 10/11** (instrukcja poniżej; aplikacja działa też na Linuksie i macOS)
- **Node.js** 22 LTS lub nowszy
- **PostgreSQL 18**
- **Python 3.12+** dla usługi OCR (opcjonalnie: bez niej działa wolniejszy tesseract.js)
- **Git for Windows** (zawiera `openssl`, potrzebny do certyfikatu HTTPS w sieci lokalnej)

Aparat w przeglądarce telefonu wymaga HTTPS, dlatego produkcja działa na `https://<ip-komputera>:3443`.

---

## Instalacja (Windows, bez Dockera)

**1. Pobierz kod i zainstaluj zależności**

```powershell
git clone <adres-repozytorium>
cd Linker
npm ci
```

**2. Zainstaluj PostgreSQL**

Zainstaluj PostgreSQL 18 instalatorem z [postgresql.org](https://www.postgresql.org/download/windows/). Działa on jako usługa Windows i startuje razem z systemem. Pozostaw nasłuch tylko na `localhost` (ustawienie domyślne).

Utwórz użytkownika i bazę:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres
```

```sql
CREATE USER linker WITH PASSWORD 'silne-haslo';
CREATE DATABASE linker OWNER linker;
\q
```

**3. Skonfiguruj środowisko**

```powershell
copy .env.example .env.local
```

Uzupełnij `.env.local` (opis zmiennych [poniżej](#zmienne-środowiskowe)). Minimum:

```env
DATABASE_URL=postgresql://linker:silne-haslo@127.0.0.1:5432/linker
BASELINKER_TOKEN=...
RETURNS_SYNC_ENABLED=true
```

**4. Utwórz tabele i pierwsze konto**

```powershell
npm run db:migrate
npm run user:create
```

`user:create` pyta o imię, e-mail, hasło i rolę. Konto działa od razu, bez restartu serwera.

**5. Zainstaluj usługę OCR (zalecane)**

```powershell
cd ocr-service
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd ..
```

Szczegóły: [`ocr-service/README.md`](ocr-service/README.md).

**6. Zbuduj aplikację**

```powershell
npm run build
```

Build na słabszym komputerze trwa kilka minut. Można go zrobić na innej maszynie i przenieść gotowy katalog.

---

## Uruchomienie

### Produkcja (komputer + telefony w sieci lokalnej)

Uruchom usługę OCR w osobnym oknie:

```powershell
ocr-service\.venv\Scripts\python ocr-service\server.py
```

Potem serwer HTTPS:

```powershell
npx tsx scripts/make-lan-cert.ts
npx tsx scripts/https-server.ts
```

Serwer wypisze adresy, np. `https://localhost:3443` i `https://192.168.1.20:3443` dla telefonu. Certyfikat jest samopodpisany, więc przeglądarka telefonu za pierwszym razem pokaże ostrzeżenie do zaakceptowania. Certyfikat odświeża się sam po zmianie adresu IP komputera.

Synchronizacja zamówień z BaseLinkerem startuje razem z serwerem (co 2 minuty), gdy `RETURNS_SYNC_ENABLED=true`.

> `scripts/start-linker.cmd` robi wszystkie te kroki jednym kliknięciem (`start-linker.cmd build` dodatkowo przebudowuje aplikację), ale obecnie uruchamia też bazę w Dockerze. Na komputerze z natywnym PostgreSQL uruchamiaj kroki ręcznie albo usuń z kopii skryptu część z Dockerem.

Aby serwer i OCR startowały same po restarcie komputera, zarejestruj je jako usługi Windows, np. przez [NSSM](https://nssm.cc), albo jako zadania w Harmonogramie zadań.

### Tryb deweloperski

```powershell
npm run dev        # http://localhost:3000
npm run dev:lan    # https://<ip>:3443, do testów na telefonie
```

W środowisku deweloperskim bazę można też uruchomić w Dockerze (`npm run db:up`, plik `compose.yaml`).

---

## Zmienne środowiskowe

Wszystkie w `.env.local` (plik nie trafia do repozytorium). Wzór: `.env.example`.

| Zmienna | Opis |
| --- | --- |
| `DATABASE_URL` | Adres PostgreSQL, `postgresql://użytkownik:hasło@host:5432/baza`. **Wymagana.** |
| `BASELINKER_TOKEN` | Token API BaseLinkera. Pusty wyłącza integrację. |
| `BASELINKER_PAUSE_MS` | Pauza między zapytaniami do BaseLinkera (domyślnie 1500, minimum 650). |
| `BASELINKER_INVENTORY_ID` | Katalog produktów BaseLinkera, z którego są zdjęcia. |
| `PRIMAVERA_TOKEN` | Token cennika hurtowni Primavera. |
| `RETURNS_SYNC_ENABLED` | `true` włącza synchronizację zamówień w tle. |
| `SYNC_SECRET` | Sekret (min. 32 znaki) do ręcznego wywołania `/api/returns/sync`. Pusty blokuje endpoint. |
| `OCR_SERVICE_URL` | Adres usługi OCR (domyślnie `http://127.0.0.1:3201`). |
| `RETURNS_EVENT_LOG` | Dziennik zdarzeń skanera (domyślnie włączony). |
| `RETURNS_LOG_OCR_TEXT` | Zapis surowego tekstu OCR w dzienniku (domyślnie włączony). |
| `RETURNS_EVENT_LOG_DIR` | Katalog dziennika (domyślnie `logs/returns`). |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Tylko dla bazy w Dockerze (`compose.yaml`). |

---

## Skrypty

| Komenda | Opis |
| --- | --- |
| `npm run dev` / `npm run dev:lan` | Serwer deweloperski (lokalnie / HTTPS w sieci) |
| `npm run build` | Build produkcyjny |
| `npm run db:migrate` | Migracje bazy |
| `npm run db:generate` | Nowa migracja ze zmian w schematach |
| `npm run user:create` | Nowe konto (interaktywnie) |
| `npm run returns:sync` | Jednorazowa synchronizacja zamówień z BaseLinkerem |
| `npm run cert:lan` | Wymuszenie nowego certyfikatu HTTPS dla sieci lokalnej |
| `npm run lint` / `npm run lint:fix` | Biome: lint i formatowanie |
| `npm run typecheck` | Sprawdzenie typów |
| `npm test` | Testy Vitest |

---

## Testy

```powershell
npm test
```

345 testów jednostkowych (Vitest). Obejmują głównie logikę dopasowania: wyciąganie tropów z tekstu OCR, normalizację telefonów i nazwisk, wykluczanie danych sklepu z etykiety, punktację i decyzję o automatycznym przyjęciu.

---

## Kopie zapasowe

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U linker -Fc linker -f backups\linker.dump
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" -U linker -d linker --clean backups\linker.dump
```

Indeks zamówień da się odtworzyć synchronizacją z BaseLinkera, ale zwrotów, kont i historii skanów już nie, więc kopia jest potrzebna.
