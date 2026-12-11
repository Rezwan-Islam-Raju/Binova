# Binova — POS / Shop Management System

Binova is a multi-tenant point-of-sale and shop-management system for Bangladeshi businesses, built around **Next.js (frontend)**, **FastAPI (backend)**, and **Playwright (end-to-end test automation)**. The product is Bengali-first: the UI strings, seeded demo data, and internal docs are primarily in Bangla.

> বাংলা পরিচিতি: **Binova** হলো দোকান ও POS ব্যবস্থাপনা সিস্টেম — বিক্রি, স্টক (FIFO), কাস্টমার লেজার, পেমেন্ট, খরচ, এবং রিপোর্ট — এক জায়গায়।

---

## Repository Layout

```
Binova/
├── Project_Frontend/                 # Next.js 15 frontend (canonical dev copy)
├── Project_FrontEnd/                 # Appears to be a duplicate/older copy of the same app
├── Project_Backend/                  # FastAPI + SQLAlchemy async backend
├── Project_BackEnd_Test_Automation/  # Node.js API-level test suite for the backend
├── Project_Frontend_Test_Automation/ # Playwright end-to-end UI test suite
├── database_erd/                     # Database ER diagrams
├── database_flow_digram/             # Database flow diagrams
└── prompt.text                       # Raw prompt / design notes
```

> **Note:** `Project_Frontend` and `Project_FrontEnd` contain the same `binova-frontend` app. Use **`Project_Frontend`** as the working copy unless told otherwise.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Browser (localhost:3002)                     │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────────────┐
│              Project_Frontend — Next.js 15 (App Router)             │
│   Dashboard · POS invoices · Products · FIFO stock layers ·         │
│   Customers/ledger · Payments · Returns · Wastage · Expenses ·     │
│   Reports (sales, P&L, due, stock, expenses) · Settings            │
│   Proxies /api/* → http://127.0.0.1:8000                            │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTP /api/v1/*
┌───────────────────────────────▼─────────────────────────────────────┐
│              Project_Backend — FastAPI + Uvicorn (:8000)            │
│   Auth (register/login/JWT) · Multi-tenant (tenant_id) ·            │
│   Business settings · Menus & permissions · Uploads                 │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ SQLAlchemy async (asyncpg)
┌───────────────────────────────▼─────────────────────────────────────┐
│              PostgreSQL — database: binova                          │
└─────────────────────────────────────────────────────────────────────┘

Test automation:
  Project_Frontend_Test_Automation — Playwright (headed Chromium via CDP :9333)
  drives the real UI through a 5-day demo scenario; requires backend+DB running.
  Project_BackEnd_Test_Automation — Node.js API-level tests against :8000.
```

---

## Tech Stack

### Project_Frontend — `Next.js 15 · React 19 · TypeScript · Tailwind CSS 4`

- App Router, strict TypeScript, custom UI component library (Tailwind-based)
- `server-only` route handlers for `/uploads/...` (dynamic env at runtime)
- Security headers via `next.config.ts`; `output: "standalone"`
- Type-safe API client generated from the backend OpenAPI spec:
  `npm run gen:api` → `src/types/api.ts` (reads `Project_BackEnd_Test_Automation/data/openapi.json`)
- Also includes Vitest unit tests and its own Playwright config
- Engine requirement: **Node.js ≥ 22**

### Project_Backend — `FastAPI · SQLAlchemy 2 (async) · Alembic · PostgreSQL`

- Async stack: `uvicorn`, `asyncpg`, `SQLAlchemy[asyncio]`, `psycopg` (sync for Alembic/seeds)
- Auth: register / login / JWT (`python-jose`, `passlib[bcrypt]`), multi-tenant via `tenant_id` on every model
- `pydantic-settings` config; timezone-aware dates via `APP_TIMEZONE=Asia/Dhaka`
- Exports: `openpyxl` (Excel), `reportlab` (PDF); uploads directory for logos/images
- Tests: `pytest` suite under `tests/`, Alembic migrations under `alembic/versions`
- Entry point: `app/main.py`

### Project_Frontend_Test_Automation — `Playwright (JavaScript)`

- 155 end-to-end tests across day-1 … day-5 spec folders (`scripts/day-*/`)
- Human-like interactions via `scripts/lib/human.js`
- One shared **headed** Chromium browser shared over CDP on port **9333**
- Fully data-driven: specs read JSON fixtures from `data/day-*/​*.json` (see `data/README.md`)
- Auto-starts the frontend dev server; **requires backend + PostgreSQL running first**
- Latest full run: **155/155 green** — report at `reports/FRONTEND_AUTOMATION_REPORT.md`

### Project_BackEnd_Test_Automation — `Node.js API tests`

- Plain Node test runner (`node --test`) hitting the REST API directly
- API contract fixture: `data/openapi.json`
- Guide doc (Bengali): `ব্যাকইন্ড টেস্ট অটোমেশন গাইড লাইন.md`

---

## Prerequisites

| Tool | Version / notes |
|---|---|
| Node.js | ≥ 22 (required by `engines` in frontend packages) |
| Python | 3.11+ (a `venv` already exists inside `Project_Backend/venv`) |
| PostgreSQL | 12+ running locally on `localhost:5432` |
| Playwright browsers | Chromium (already installed for the headed-CDP setup) |

---

## Setup & Run

### 1. Database

Create the database once:

```sql
CREATE DATABASE binova;
```

### 2. Backend — `Project_Backend`

```bash
cd Project_Backend
# use the existing virtualenv
venv\Scripts\python.exe -m pip install -r requirements.txt   # if deps are missing
venv\Scripts\python.exe -m alembic upgrade head             # apply migrations
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Configuration lives in **`app/.env`** (contains the database URL, JWT secret, `APP_TIMEZONE`, etc.). **Never commit or paste its contents into docs/READMEs.**
- Default DB URL shape: `postgresql+asyncpg://postgres:<password>@localhost:5432/binova` — the password is only in `app/.env`.
- Swagger UI is available at `http://127.0.0.1:8000/docs` while the server runs.

### 3. Frontend — `Project_Frontend`

```bash
cd Project_Frontend
npm install
npm run dev          # http://localhost:3002
```

- `/api/*` requests are proxied to the backend at `127.0.0.1:8000`.
- Useful scripts: `npm run build`, `npm run lint`, `npm run typecheck`,
  `npm run test:unit` (Vitest), `npm run gen:api` (regenerate TS types from OpenAPI).

### 4. Playwright E2E — `Project_Frontend_Test_Automation`

**Prerequisite:** backend (`:8000`) and PostgreSQL must already be running — the suite seeds real data through the UI.

```bash
cd Project_Frontend_Test_Automation
npm install

npm run day1     # auth, users, categories, attributes, business settings, payment methods
npm run day2     # products + FIFO stock layers
npm run day3     # customers + sales invoices (POS)
npm run day4     # payments, returns, expenses
npm run day5     # collections + dashboard/report reconciliation
npm run days     # all five days in sequence
```

- The suite opens **one headed Chromium window** (CDP on port 9333) so the demo can be watched; close leftover browsers with `npm run browser:close`.
- Each run is driven by JSON fixtures in `data/day-*/` — see `data/README.md` for the 5-day demo story.
- Full report lands in `reports/FRONTEND_AUTOMATION_REPORT.md`.

### 5. Backend API tests — `Project_BackEnd_Test_Automation`

```bash
cd Project_BackEnd_Test_Automation
npm install
npm test            # or npm run test:verbose / test:unit
```

---

## Test Credentials (demo/seeded data only)

The demo shop is **"Rahman General Store"** (Dhaka, Bangladesh). Seeded test accounts used by the automation suite include:

| Role | Email | Password |
|---|---|---|
| Owner / Admin | `rahim@rahmangeneral.com` | `Rahim@2026` |

These credentials exist only in **test/seed data** — they are not real user accounts and must not be used anywhere else. There are also 2 Manager and 2 Salesman accounts created by the day-1 fixtures (see `Project_Frontend_Test_Automation/data/day-1/users.json`).

---

## Project Structure Highlights

### Project_Frontend/src

```
src/
├── app/            # App Router pages (dashboard, invoices, products, reports, settings…)
├── components/     # Shared UI components
├── features/       # Feature modules (sales, stock, customers, reports, settings…)
├── hooks/  lib/  middleware.ts  instrumentation.ts
└── types/api.ts    # Generated from backend OpenAPI (npm run gen:api)
```

### Project_Backend/app

```
app/
├── main.py         # FastAPI app entry
├── api/v1/         # Versioned REST routers
├── core/           # Settings, security, DB engine/session
├── models/         # SQLAlchemy models (tenant, user, product, invoice, stock, …)
├── schemas/        # Pydantic request/response schemas
├── services/       # Business logic
└── utils/
alembic/            # Migrations
app/.env            # LOCAL SECRETS — never commit/share
```

### Project_Frontend_Test_Automation

```
scripts/
├── day-1 … day-5/  # Playwright spec files per feature day
└── lib/            # browser.js (shared CDP Chromium), human.js, data.js, fixture.js…
data/
├── day-1 … day-5/  # JSON fixtures driving every spec (see data/README.md)
└── README.md       # Bengali guide to the fixture format
reports/            # FRONTEND_AUTOMATION_REPORT.md
playwright.config.js
```

---

## Documentation (Bengali)

Internal docs are written in Bangla:

- `Project_Backend/প্রজেক্টের ব্যাকএন্ড স্ট্রাকচার.md` — backend project structure
- `Project_Backend/ব্যাকএন্ডের জন্য স্প্রিন্ট প্ল্যানিং.md` — backend sprint planning
- `Project_Frontend/ফ্রন্টএন্ডের প্রজেক্ট স্ট্রাকচার.md` — frontend project structure
- `Project_Frontend/ফ্রন্টএন্ডের জন্য স্প্রিন্ট প্ল্যানিং.md` — frontend sprint planning
- `Project_Frontend_Test_Automation/ফ্রন্টইন্ড টেস্ট অটোমেশন গাইড লাইন.md` — frontend automation guide
- `Project_BackEnd_Test_Automation/ব্যাকইন্ড টেস্ট অটোমেশন গাইড লাইন.md` — backend automation guide
- `Project_Frontend_Test_Automation/data/README.md` — fixture format & 5-day demo story

---

## Typical Local Workflow

```bash
# Terminal 1 — backend
cd Project_Backend && venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — frontend
cd Project_Frontend && npm run dev        # http://localhost:3002

# Terminal 3 — e2e (when you want the full regression)
cd Project_Frontend_Test_Automation && npm run days
```

## Security Notes

- `Project_Backend/app/.env` contains the DB password and JWT secret — keep it local, never commit or copy into docs.
- `Project_Frontend/Test` seed credentials (`rahim@rahmangeneral.com` / `Rahim@2026`) are demo data only.
- The frontend serves security headers (`X-Frame-Options: DENY`, `nosniff`, etc.) via `next.config.ts`.
