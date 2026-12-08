# Linker

> 🇵🇱 Wersja polska: [README.pl.md](README.pl.md)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Tests](https://img.shields.io/badge/tests-345%20passing-brightgreen)](#tests)

Internal warehouse app for an online shop: a phone-based scanner for processing returns and a wholesaler product browser, integrated with BaseLinker.

---

## About the Project

The shop's warehouse receives return parcels every day from many carriers (InPost, DPD, DHL, Orlen Paczka, Allegro One and others). Until now, each return had to be looked up manually in BaseLinker by parcel number, name or phone number from the label, and return labels often don't include the order number.

Linker replaces that lookup. An employee points the phone camera at a label, and the app:

- reads barcodes and label text (OCR),
- extracts traces from them: parcel numbers, Allegro return numbers, phone numbers (including foreign ones), postcodes, names,
- matches the order against a local index of BaseLinker orders and estimates match confidence,
- accepts the return automatically when the match is certain, and otherwise shows candidates with a match percentage and a product list to check.

Weak traces, such as a postcode alone, never produce an automatic match. The employee always gets a warning and makes the decision.

The second part of the app is a browser for the wholesaler's (Primavera) price list, with search and product images.

---

## Features

- **Returns scanner** in the phone browser: barcodes (`BarcodeDetector` / zxing-wasm in a Web Worker), OCR through a local RapidOCR service with tesseract.js as a fallback, tap-to-aim, screen wake lock.
- **Order matching** based on scoring in bits: each trace is weighted by how rare it is in the index; automatic acceptance requires an identifying trace and a clear margin.
- **Manual entry**: parcel number or its ending, Allegro return number `A00…`, phone number, first and last name.
- **Returns list, details and statistics**: products, condition, corrections, navigation between returns, export.
- **Background sync with BaseLinker**: orders, parcels and the returns module, with a request queue that respects API limits.
- **Event log** (JSONL) and saved label frames for unmatched scans, for analysing match quality.
- **Authentication** with roles (employee, admin), database sessions, argon2 password hashing.

---

## Tech Stack

- **Next.js 16** (App Router, React Compiler, typed routes), **React 19**
- **TypeScript** in strict mode, **Zod** for validating API data and forms
- **PostgreSQL 18** + **Drizzle ORM**
- **Tailwind CSS 4**, **base-ui** + **shadcn/ui**, TanStack Table, motion
- **OCR**: Python service with [RapidOCR](https://github.com/RapidAI/RapidOCR) (ONNX models, offline) and tesseract.js as a fallback
- **Testing**: Vitest · **Linting and formatting**: Biome

---

## Architecture

The code is organized by feature. The detailed rules are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (in Polish).

```
src/
├── app/                    # Thin controllers: input validation, one service call, render
├── features/
│   ├── auth/               # Login, sessions, roles
│   ├── products/           # Primavera price list
│   ├── returns/            # Returns: scanner, matching, BaseLinker sync
│   │   ├── components/     # UI (scanner, list, details)
│   │   ├── model/          # Types, Zod schemas, constants
│   │   ├── server/         # sources/ → repositories/ → services/ (server only)
│   │   └── utils/          # Pure logic: traces, scoring, normalization (tested)
│   └── app-sidebar/
├── database/               # Client, Drizzle schemas, migrations
└── shared/                 # Feature-agnostic components, hooks and utilities
ocr-service/                # RapidOCR service (Python, 127.0.0.1 only)
scripts/                    # Accounts, sync, LAN certificate, HTTPS server, production start
```

Scan flow:

```
Phone (camera) → barcodes in a Web Worker
               → JPEG frame → /api/returns/ocr → RapidOCR (127.0.0.1:3201)
Text + barcodes → traces → order index (PostgreSQL) → scoring → return or candidates
```

---

## Requirements

- **Windows 10/11** (instructions below; the app also runs on Linux and macOS)
- **Node.js** 22 LTS or newer
- **PostgreSQL 18**
- **Python 3.12+** for the OCR service (optional: without it, the slower tesseract.js is used)
- **Git for Windows** (includes `openssl`, needed for the LAN HTTPS certificate)

The camera in a phone browser requires HTTPS, so production runs on `https://<computer-ip>:3443`.

---

## Installation (Windows, without Docker)

**1. Get the code and install dependencies**

```powershell
git clone <repository-url>
cd Linker
npm ci
```

**2. Install PostgreSQL**

Install PostgreSQL 18 with the installer from [postgresql.org](https://www.postgresql.org/download/windows/). It runs as a Windows service and starts with the system. Keep it listening on `localhost` only (the default).

Create a user and a database:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres
```

```sql
CREATE USER linker WITH PASSWORD 'strong-password';
CREATE DATABASE linker OWNER linker;
\q
```

**3. Configure the environment**

```powershell
npm run env:setup
```

The script asks for the tokens and database connection details and writes `.env.local` (with a generated `SYNC_SECRET`). Variables are described [below](#environment-variables); `.env.example` is the reference template.

**4. Create the tables and the first account**

```powershell
npm run db:migrate
npm run user:create
```

`user:create` asks for a name, email, password and role. The account works immediately, without restarting the server.

**5. Install the OCR service (recommended)**

```powershell
cd ocr-service
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd ..
```

Details: [`ocr-service/README.md`](ocr-service/README.md).

**6. Build the app**

```powershell
npm run build
```

On a slower computer the build takes a few minutes. You can build on another machine and copy the result.

---

## Running

### Production (computer + phones on the local network)

Start the OCR service in a separate window:

```powershell
ocr-service\.venv\Scripts\python ocr-service\server.py
```

Then the HTTPS server:

```powershell
npx tsx scripts/make-lan-cert.ts
npx tsx scripts/https-server.ts
```

The server prints its addresses, e.g. `https://localhost:3443` and `https://192.168.1.20:3443` for the phone. The certificate is self-signed, so the phone browser shows a warning to accept the first time. The certificate is regenerated automatically when the computer's IP address changes.

Order sync with BaseLinker starts with the server (every 2 minutes) when `RETURNS_SYNC_ENABLED=true`.

> `scripts/start-linker.cmd` runs all of these steps in one click (it does not use Docker and expects PostgreSQL running as a Windows service). `start-linker.cmd build` also runs database migrations and rebuilds the app.

To start the server and OCR automatically after a reboot, register them as Windows services, e.g. with [NSSM](https://nssm.cc), or as Task Scheduler tasks.

### Development

```powershell
npm run dev        # http://localhost:3000
npm run dev:lan    # https://<ip>:3443, for testing on a phone
```

For development, the database can also run in Docker (`npm run db:up`, `compose.yaml`).

---

## Environment Variables

All variables go in `.env.local` (never committed). Template: `.env.example`.

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL URL, `postgresql://user:password@host:5432/database`. **Required.** |
| `BASELINKER_TOKEN` | BaseLinker API token. Empty disables the integration. |
| `BASELINKER_PAUSE_MS` | Pause between BaseLinker requests (default 1500, minimum 650). |
| `BASELINKER_INVENTORY_ID` | BaseLinker product catalog used for product images. |
| `PRIMAVERA_TOKEN` | Primavera wholesaler price list token. |
| `RETURNS_SYNC_ENABLED` | `true` enables background order sync. |
| `SYNC_SECRET` | Secret (min. 32 characters) for calling `/api/returns/sync` manually. Empty blocks the endpoint. |
| `OCR_SERVICE_URL` | OCR service URL (default `http://127.0.0.1:3201`). |
| `RETURNS_EVENT_LOG` | Scanner event log (enabled by default). |
| `RETURNS_LOG_OCR_TEXT` | Stores raw OCR text in the event log (enabled by default). |
| `RETURNS_EVENT_LOG_DIR` | Event log directory (default `logs/returns`). |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Only for the Docker database (`compose.yaml`). |

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` / `npm run dev:lan` | Development server (local / HTTPS on the network) |
| `npm run build` | Production build |
| `npm start` / `npm run start:lan` | Run the production build (local / HTTPS on the network, builds first) |
| `npm run env:setup` | Create `.env.local` for production (interactive) |
| `npm run db:up` / `npm run db:down` | Start / stop the development database in Docker (`compose.yaml`) |
| `npm run db:migrate` | Run database migrations |
| `npm run db:generate` | Generate a migration from schema changes |
| `npm run user:create` | Create an account (interactive) |
| `npm run returns:sync` | One-off order sync with BaseLinker |
| `npm run returns:backfill` | Fill the customer name, ZO number and WMS code stored in returns that do not have them yet (e.g. after importing older returns or after the migration that added these columns). Reads the order index first, then BaseLinker for orders outside it, one call per order. Safe to run again |
| `npm run cert:lan` | Force a new LAN HTTPS certificate |
| `npm run demo:services` | Demo only: fake BaseLinker API on `127.0.0.1:4010` |
| `npm run seed` | Demo only: reset the `*_demo` database, create the demo account, index orders from the fake API and add sample returns |
| `npm run demo:labels` | Demo only: write the scan labels to `.demo/demo-labels.html` (the demo also serves them at `/demo/labels`) |
| `npm run lint` / `npm run lint:fix` | Biome: lint and formatting |
| `npm run format` | Biome: formatting only |
| `npm run typecheck` | Type check |
| `npm test` | Vitest tests |
| `npm run bench` | Benchmark of order scoring (run manually) |

---

## Tests

```powershell
npm test
```

345 unit tests (Vitest). They mainly cover the matching logic: extracting traces from OCR text, normalizing phone numbers and names, excluding the shop's own data from labels, scoring, and the auto-accept decision.

---

## Backups

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U linker -Fc linker -f backups\linker.dump
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" -U linker -d linker --clean backups\linker.dump
```

The order index can be rebuilt by syncing with BaseLinker, but returns, accounts and scan history cannot, so backups are required.
