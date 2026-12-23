# Linker

> 🇵🇱 Wersja polska: [README.pl.md](README.pl.md)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Tests](https://img.shields.io/badge/tests-389%20passing-brightgreen)](#running-tests)

Warehouse app for an online shop: point a phone at a return parcel and it finds the order, even when the label has no order number. · [Try it live ↓](#live-demo)

---

## Live Demo

| What           | URL                                                                                  |
| -------------- | ------------------------------------------------------------------------------------ |
| App            | [linker-demo.duckdns.org](https://linker-demo.duckdns.org)                           |
| Labels to scan | [linker-demo.duckdns.org/demo/labels](https://linker-demo.duckdns.org/demo/labels)   |

1. Open the app on your phone and log in with the demo account shown on the login screen.
2. Open the labels page on a computer screen.
3. Start the scanner and point the phone at a label.

The demo uses generated orders and a fake BaseLinker API, with no real customer data. It resets every night. The interface is in Polish.

---

## About the Project

The shop's warehouse receives return parcels every day from many carriers (InPost, DPD, DHL, Orlen Paczka, Allegro One and others). Each one had to be looked up manually in BaseLinker, the shop's order management system, by parcel number, name or phone number.

The label often doesn't help. Carriers put their own return label on the parcel, with a number BaseLinker doesn't know, and customer details are masked (`7320***83`, `m*** ka***`).

Linker replaces that lookup. The phone reads barcodes and printed text from the camera stream, and the app combines the pieces into a match against a local index of recent orders. A certain match is accepted automatically. An uncertain one shows up to three candidates with a match percentage and their products, and the employee decides.

The app runs in production in the shop's warehouse, on a separate private deployment. It also includes a browser for the price list of the shop's wholesaler, Primavera.

---

## Features

- **Returns scanner** in the phone browser: barcodes, OCR, tap-to-aim, screen wake lock
- **Order matching** by partial and masked data, tolerant of OCR mistakes
- **Manual entry**: parcel number or its ending, Allegro return number, phone number, name
- **Returns list and details**: products, condition, quantities, notes, corrections, change history, CSV export
- **Scan statistics** and an event log for tuning match quality
- **Background sync with BaseLinker**: orders, parcels and marketplace returns
- **Wholesaler price list** with search and product images

---

## Tech Stack

- **Next.js 16** (App Router, React Compiler, typed routes), **React 19**
- **TypeScript** strict, **Zod** for API data, forms and environment variables
- **PostgreSQL 18** + **Drizzle ORM**
- **Tailwind CSS 4**, **Base UI** + **shadcn/ui**, TanStack Table, Motion
- **Barcodes**: `BarcodeDetector` with a zxing-wasm ponyfill, in a Web Worker
- **OCR**: [RapidOCR](https://github.com/RapidAI/RapidOCR) service in Python (ONNX, offline), tesseract.js as a fallback
- **Testing and linting**: Vitest, Biome
- **CI/CD**: GitHub Actions, Docker images in GHCR

---

## Roles

| Role       | Permissions                                                                       |
| ---------- | --------------------------------------------------------------------------------- |
| `employee` | Scans and edits returns, marks corrections, exports CSV, browses the price list   |
| `admin`    | Everything above, plus viewing and marking refunds                                |

There is no public sign-up. Accounts are created with `npm run user:create`.

---

## Architecture

### Scan flow

```
Phone camera
  → barcodes (Web Worker)
  → JPEG frame → POST /api/returns/ocr → RapidOCR
  → traces (parcel number, phone, name, postcode, ...)
  → voting across frames
  → POST /api/returns/search → scoring against the order index
  → auto: return saved | candidates: employee picks | none: manual entry
```

### Request lifecycle

```
app/ (page, route handler) or Server Action
  → Zod schema (input validation)
  → service (business logic)
  → repository (database, cache)
  → source + mapper (BaseLinker, Primavera, OCR)
```

Code is organized by feature, and dependencies go one way. Biome blocks forbidden imports between layers, and `server-only` fails the build if server code reaches the browser. Full rules: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (in Polish).

### Order matching

**Scoring in bits.** A trace that fits `m` of `N` indexed orders gives each of them `log2(N/m)` bits, so a rare parcel number weighs a lot and a common postcode very little.

**Patterns with gaps.** A masked phone number, a blurred digit and a tie between frames are all the same thing: a pattern with known characters, alternatives and holes. Typical OCR confusions (5↔6, 3↔8) cost less than other differences.

**Automatic acceptance** needs all three: enough bits to single out one order, at least 3 bits of lead over the second one, and an identifying trace (parcel number, order number or most of a phone number). A name or postcode alone never accepts a return.

More details: [`docs/zwroty.md`](docs/zwroty.md) (in Polish).

---

## Project Structure

```
Linker/
├── src/
│   ├── app/                    # Routing and thin controllers
│   ├── features/
│   │   ├── auth/               # Login, sessions, roles
│   │   ├── demo/               # Guided tour, generated orders and labels
│   │   ├── products/           # Wholesaler price list
│   │   └── returns/            # Scanner, matching, BaseLinker sync
│   │       ├── components/     # UI
│   │       ├── model/          # Types, Zod schemas, constants
│   │       ├── server/         # sources, mappers, repositories, services
│   │       └── utils/          # Pure logic: traces, scoring, normalization
│   ├── database/               # Client, Drizzle schemas, migrations
│   └── shared/                 # Feature-agnostic components, hooks, utilities
├── ocr-service/                # RapidOCR service (Python)
├── scripts/                    # Accounts, sync, HTTPS on the local network, demo
├── docs/                       # Architecture, returns module, design, demo deployment
├── compose.yaml                # Development database
└── compose.demo.yaml           # Public demo
```

---

## Database Schema

Main tables and columns:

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

  users ||--o{ sessions : "logs in"
  users ||--o{ returns : "receives"
  users ||--o{ return_events : "makes changes"
  users ||--o{ scan_logs : "scans"
  returns ||--o{ return_items : "contains"
  returns ||--o{ return_events : "has history"
  indexed_orders ||--o{ indexed_packages : "shipped in"
  indexed_orders ||--o{ indexed_order_items : "contains"
```

`returns.order_id` has no foreign key on purpose: the index keeps only the last 45 days of orders, and returns stay. Not shown: `indexed_order_returns` (marketplace returns), `product_images` and `sync_state` (sync cursors).

---

## Getting Started

The quickest way to run the app is with demo data. It needs no BaseLinker or Primavera token.

**Prerequisites:** Node.js 22 LTS or newer, PostgreSQL 18 (or Docker). Optional: Python 3.12+ for the OCR service.

**1. Clone and install**

```bash
git clone https://github.com/MKabaja/Linker.git
cd Linker
npm ci
```

**2. Create `.env.local`**

```bash
POSTGRES_USER=linker
POSTGRES_PASSWORD=choose-a-password
POSTGRES_DB=linker_demo
DATABASE_URL=postgresql://linker:choose-a-password@localhost:5432/linker_demo
BASELINKER_TOKEN=demo-token
BASELINKER_ENDPOINT=http://127.0.0.1:4010/connector.php
RETURNS_SYNC_ENABLED=true
SHOP_PROFILE=demo
DEMO_MODE=true
DEMO_USER_EMAIL=demo@linker.local
DEMO_USER_PASSWORD=choose-a-demo-password
```

**3. Start the database and create the tables**

```bash
npm run db:up        # Docker; skip it if you use your own PostgreSQL
npm run db:migrate
```

**4. Start the fake BaseLinker API** and leave it running in a separate terminal

```bash
npm run demo:services
```

**5. Seed the data and start the app**

```bash
npm run seed
npm run dev
```

> `npm run seed` wipes the database. It refuses to run unless the database name ends with `_demo` and the BaseLinker address is local.

The app is available at `http://localhost:3000`, and the labels to scan at `http://localhost:3000/demo/labels`.

**6. OCR service (recommended, Windows example)**

```powershell
cd ocr-service
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python server.py
```

Without it the app falls back to tesseract.js, which is slower and less accurate. Details: [`ocr-service/README.md`](ocr-service/README.md) (in Polish).

**7. Scanning with a phone**

Phone browsers allow the camera only over HTTPS. This command serves the app on the local network with a self-signed certificate, which you accept once on the phone. It needs `openssl` (included in Git for Windows).

```bash
npm run dev:lan      # https://<computer-ip>:3443
```

---

## Running with Real Data

Create an empty PostgreSQL database, then:

```bash
npm run env:setup    # asks for tokens and database details, writes .env.local
npm run db:migrate
npm run user:create  # first account
npm run start:lan    # builds and serves https://<computer-ip>:3443
```

Order sync starts with the server and runs every 2 minutes. On Windows, `scripts/start-linker.cmd` starts the OCR service and the server in one click; `start-linker.cmd build` also runs migrations and rebuilds the app.

The order index can be rebuilt from BaseLinker, but returns, accounts and scan history cannot, so back up the database:

```bash
pg_dump -U linker -Fc linker -f linker.dump
pg_restore -U linker -d linker --clean linker.dump
```

The public demo is deployed by GitHub Actions on every push to `main`: checks, Docker images, then an update on the server. Step by step: [`docs/deploy-demo.md`](docs/deploy-demo.md) (in Polish).

---

## Environment Variables

All variables go in `.env.local`, which is never committed. Template: `.env.example`.

| Variable                                            | Description                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`                                      | PostgreSQL URL. **Required.**                                                  |
| `BASELINKER_TOKEN`                                  | BaseLinker API token. Empty disables the integration                           |
| `BASELINKER_ENDPOINT`                               | BaseLinker API address. Empty means the real API                               |
| `BASELINKER_PAUSE_MS`                               | Pause between BaseLinker requests (default 1500, minimum 650)                  |
| `BASELINKER_INVENTORY_ID`                           | BaseLinker catalog used for product images                                     |
| `PRIMAVERA_TOKEN`                                   | Wholesaler price list token                                                    |
| `PRIMAVERA_PRICELIST_URL`                           | Price list address. Empty means the default one                                |
| `RETURNS_SYNC_ENABLED`                              | `true` enables background order sync                                           |
| `SYNC_SECRET`                                       | Secret for `POST /api/returns/sync` (min. 32 characters). Empty blocks it      |
| `OCR_SERVICE_URL`                                   | OCR service address (default `http://127.0.0.1:3201`)                          |
| `RETURNS_EVENT_LOG`                                 | `false` disables the event log                                                 |
| `RETURNS_LOG_OCR_TEXT`                              | `false` keeps raw OCR text out of the event log                                |
| `RETURNS_EVENT_LOG_DIR`                             | Event log directory (default `logs/returns`)                                   |
| `SHOP_PROFILE`                                      | Shop details ignored on labels: `kozacka` (default) or `demo`                  |
| `DEMO_MODE`                                         | `true` shows the demo account, guided tour and `/demo/labels`                  |
| `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`             | Demo account. The password is shown publicly on the login screen               |
| `DEMO_SERVICES_PORT`                                | Port of the fake BaseLinker API (default 4010)                                 |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Only for the database in Docker                                                |

---

## Scripts

| Command                             | Description                                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run dev` / `npm run dev:lan`   | Development server (local / HTTPS on the network)                                        |
| `npm run build`                     | Production build                                                                         |
| `npm start` / `npm run start:lan`   | Production server (local / HTTPS on the network, builds first)                           |
| `npm run env:setup`                 | Create `.env.local` for production (interactive)                                         |
| `npm run db:up` / `npm run db:down` | Start / stop the database in Docker                                                      |
| `npm run db:migrate`                | Run database migrations                                                                  |
| `npm run db:generate`               | Generate a migration after a schema change                                               |
| `npm run user:create`               | Create an account (interactive)                                                          |
| `npm run returns:sync`              | One-off order sync with BaseLinker                                                       |
| `npm run returns:backfill`          | Fill in missing customer and order numbers in older returns. Safe to run again           |
| `npm run cert:lan`                  | Force a new HTTPS certificate for the local network                                      |
| `npm run demo:services`             | Demo: fake BaseLinker API                                                                |
| `npm run seed`                      | Demo: reset the `*_demo` database and fill it with sample data                           |
| `npm run demo:labels`               | Demo: write the labels to `.demo/demo-labels.html`                                       |
| `npm run lint` / `npm run lint:fix` | Biome: check / check and fix                                                             |
| `npm run format`                    | Biome: formatting only                                                                   |
| `npm run typecheck`                 | Type check                                                                               |
| `npm test`                          | Unit tests                                                                               |
| `npm run bench`                     | Benchmark of order scoring (run manually)                                                |

---

## API Reference

Pages use Server Components and Server Actions. Route handlers exist only where those don't fit: binary uploads, cancellable requests, file downloads and external calls.

| Method | Path                               | Auth          | Description                                            |
| ------ | ---------------------------------- | ------------- | ------------------------------------------------------ |
| POST   | `/api/returns/ocr`                 | Session       | JPEG frame (max 3 MB) → recognized lines of text       |
| POST   | `/api/returns/search`              | Session       | Traces → matching order or candidates                  |
| POST   | `/api/returns/events`              | Session       | Batch of scanner events for the event log              |
| GET    | `/api/returns/export?date=`        | Session       | Returns from a given day (`YYYY-MM-DD`) as CSV         |
| POST   | `/api/returns/sync`                | Bearer secret | Starts an order sync, e.g. from an external cron       |

---

## Technical Decisions

**OCR on the server, not on the phone**
Return labels often carry the original parcel number only as small print, so OCR does most of the work. A phone browser can't run a good enough model, and RapidOCR reads long numbers much better than tesseract. The phone sends a frame only after the previous answer arrives, and the server keeps just the newest waiting frame per scan.

**Local order index**
BaseLinker can't search by parcel number, name or postcode, and it limits requests to 100 per minute. Linker therefore syncs the last 45 days of orders to PostgreSQL and scores them in memory. Scanning doesn't wait for BaseLinker, apart from a rare fallback for an exact order number missing from the index.

**Database sessions instead of JWT**
A JWT stays valid until it expires. A session in the database can be revoked at once, which matters for logging out or deactivating an account. Sessions last 30 days, so a warehouse phone doesn't keep asking for a password.

**Route handlers for the scanner**
OCR and search run in parallel and outdated requests are aborted. Server Actions run one after another and can't be cancelled, so the scanner uses route handlers with `AbortController`.

**Barcodes and OCR instead of an AI model**
A test on 10 real labels showed barcodes working on every sample, and OCR covering the one label type whose barcode leads nowhere. That made an AI model unnecessary.

**One codebase for production and demo**
The demo is the same app with different environment variables. Only the BaseLinker API is fake, so sync, matching and OCR run exactly as in production.

---

## Security

- **Passwords**: argon2id. Unknown e-mail, wrong password and locked account give the same answer, checked against a dummy hash to even out response times
- **Login limits**: 10 failed attempts lock an account for 15 minutes, plus 20 attempts per IP per 15 minutes
- **Sessions**: `httpOnly`, `Secure`, `SameSite=Lax` cookie; the database stores only a SHA-256 hash of the token
- **Permissions**: checked on the server in every page, Server Action and session-protected route handler, not only hidden in the UI
- **Read-only integration**: the BaseLinker client allows only `get*` methods, so Linker can't change orders in the shop
- **Input**: validated with Zod, with size limits on request bodies
- **Customer data**: the order index keeps only the normalized fields needed for matching, and the event log is deleted after 30 days

---

## Known Limitations

- **Single instance**: the order index, BaseLinker queue and IP login limit live in process memory. Running several instances would need shared state
- **45-day window**: returns of older orders are found only by an exact order or marketplace number
- **Reverse proxy**: the IP limit trusts `X-Forwarded-For`, so the proxy must overwrite that header
- **Demo**: the wholesaler price list needs a real token, so it isn't available there

---

## Planned Improvements

- **Purchase list**: collect products missing from open orders and check their availability at the wholesaler
- **User management screen** instead of a command-line script

---

## Running Tests

```bash
npm test
```

389 unit tests in 54 files. They cover business and security rules in pure functions: extracting traces from OCR text, normalizing phone numbers and names, scoring, the automatic acceptance decision and login limits. Rendering and configuration are deliberately not tested.

GitHub Actions runs linting, the type check and tests before every demo deployment.
