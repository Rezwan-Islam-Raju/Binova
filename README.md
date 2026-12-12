# Binova

**Multi-tenant POS & shop-management system** — sales, FIFO stock, customer ledger, payments, returns, expenses, and reports — built for Bangladeshi businesses.

[![Frontend](https://img.shields.io/badge/frontend-Next.js%2015%20%C2%B7%20React%2019-000?logo=next.js)](Project_Frontend)
[![Backend](https://img.shields.io/badge/backend-FastAPI%20%C2%B7%20SQLAlchemy%20async-009688?logo=fastapi)](Project_Backend)
[![Database](https://img.shields.io/badge/database-PostgreSQL-4169E1?logo=postgresql)](#)
[![E2E](https://img.shields.io/badge/e2e-Playwright%20%C2%B7%20155%20tests-2EAD33?logo=playwright)](Project_Frontend_Test_Automation)

The product UI is **Bengali-first**; all code, comments, and documentation are in English.

---

## Table of Contents

- [Repository Layout](#repository-layout)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Setup & Run](#setup--run)
- [Testing](#testing)
- [Demo Credentials](#demo-credentials)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Security Notes](#security-notes)

---

## Repository Layout

This is a **polyrepo in a single git repository** — each project manages its own dependencies.

```
Binova/
├── Project_Frontend/                 # Next.js 15 frontend (canonical copy)
├── Project_FrontEnd/                 # Same directory as above on Windows (case-insensitive FS)
├── Project_Backend/                  # FastAPI + SQLAlchemy async backend
├── Project_Frontend_Test_Automation/ # Playwright E2E UI suite (155 tests)
├── Project_BackEnd_Test_Automation/  # Node.js API-level test suite
├── Product_Engineering/              # Product docs, ERD, user journeys, design-system prototype
├── database_erd/                     # Interactive ER diagram (HTML)
├── database_flow_digram/             # Interactive data-flow diagram (HTML)
├── README.md                         # This file
└── prompt.text                       # Raw design notes
```

> **Windows note:** `Project_Frontend` and `Project_FrontEnd` resolve to the same folder. Use `Project_Frontend` as the canonical name in commands and docs.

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
│   Server routes proxy /api/* → http://127.0.0.1:8000                │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTP /api/v1/*  (JWT Bearer)
┌───────────────────────────────▼─────────────────────────────────────┐
│              Project_Backend — FastAPI + Uvicorn (:8000)            │
│   Auth (register/login/JWT/OTP) · Multi-tenant (tenant_id) ·        │
│   Business settings · Menus & permissions · Uploads                 │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ SQLAlchemy 2 async (asyncpg)
┌───────────────────────────────▼─────────────────────────────────────┐
│              PostgreSQL — database: binova                          │
└─────────────────────────────────────────────────────────────────────┘

Test automation:
  Project_Frontend_Test_Automation — Playwright, headed Chromium via CDP :9333
    drives the real UI through a 5-day demo scenario; requires backend+DB running.
  Project_BackEnd_Test_Automation — Node.js API-level tests against :8000.
```

---

## Tech Stack

### `Project_Frontend` — Next.js 15 · React 19 · TypeScript · Tailwind CSS 4

- App Router, strict TypeScript, custom design-system component library (Tailwind v4 tokens, dark/light themes)
- Server-side session auth: HttpOnly cookies, `server-only` route handlers, `/uploads` proxy
- Security headers via `next.config.ts`; `output: "standalone"`; optional Docker (`docker/`, `docker-compose.yml`)
- Type-safe API client generated from the backend OpenAPI spec: `npm run gen:api` → `src/types/api.ts`
- Tests: Vitest unit tests (`tests/unit/`) + Playwright config (`tests/e2e/`)
- **Node.js ≥ 22** required

### `Project_Backend` — FastAPI · SQLAlchemy 2 (async) · Alembic · PostgreSQL

- Async stack: `uvicorn`, `asyncpg` (runtime), `psycopg` (Alembic/tests)
- Auth: register / login / JWT (`python-jose`, `passlib[bcrypt]`), password-reset OTP, token blacklist on logout
- **Multi-tenancy:** `tenant_id` on every model, resolved from the JWT — cross-tenant access returns 404
- Menu-based permissions per role (Admin / Manager / Salesman)
- `pydantic-settings` config via `app/.env`; timezone-aware dates (`APP_TIMEZONE=Asia/Dhaka`)
- Exports: Excel (`openpyxl`), PDF (`reportlab`); uploads dir for logos/images
- Swagger UI at `/docs` (disabled when `APP_ENV=production`)
- Tests: `pytest` suite under `tests/` (separate `test_binova` schema); Alembic migrations under `alembic/versions`
- Entry point: `app/main.py`

### `Project_Frontend_Test_Automation` — Playwright (JavaScript)

- **155 end-to-end tests** across `scripts/day-1` … `scripts/day-5`, fully data-driven by JSON fixtures in `data/day-*/`
- Human-like interactions (`scripts/lib/human.js`): per-character typing, realistic typos, mouse movement, pauses
- One shared **headed** Chromium window over CDP (port **9333**, persistent profile `.state/chrome-profile`) — the demo can be watched live
- Serial execution (`workers: 1`), idempotent specs — safe to re-run
- Auto-starts the frontend dev server; **requires backend + PostgreSQL running first**
- Latest full run: **155/155 green** — see `reports/FRONTEND_AUTOMATION_REPORT.md`

### `Project_BackEnd_Test_Automation` — Node.js API tests

- Custom runner (`run.js`, `node --test`) hitting the REST API directly
- OpenAPI contract fixture: `data/openapi.json`
- Guide: `backend-test-automation-guide.md`

---

## Prerequisites

| Tool | Version / notes |
|---|---|
| Node.js | ≥ 22 (`engines` in frontend packages) |
| Python | 3.12 recommended (venv already exists in `Project_Backend/venv`) |
| PostgreSQL | 12+ on `localhost:5432`, database `binova` |
| Playwright | Chromium (installed; headed mode via CDP) |

---

## Setup & Run

### 1. Database

```sql
CREATE DATABASE binova;
```

### 2. Backend — `Project_Backend`

```bash
cd Project_Backend
venv\Scripts\python.exe -m pip install -r requirements.txt   # if deps are missing
copy app\.env.example app\.env                                # then fill in values
venv\Scripts\python.exe -m alembic upgrade head               # apply migrations
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Config lives in **`app/.env`** (database URL, JWT secret, timezone, SMTP, upload settings). **Never commit or share it.**
- Key env vars: `DATABASE_URL`, `JWT_SECRET_KEY`, `APP_ENV`, `APP_TIMEZONE`, `CORS_ORIGINS`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `SMTP_*`, `UPLOAD_DIR`, `MAX_UPLOAD_SIZE_MB`
- Swagger UI: `http://127.0.0.1:8000/docs`

### 3. Frontend — `Project_Frontend`

```bash
cd Project_Frontend
npm install
copy .env.example .env.local      # if present; set BACKEND_API_URL if needed
npm run dev                       # http://localhost:3002
```

- Env vars: `BACKEND_API_URL` (default `http://localhost:8000`), `SESSION_COOKIE_SECURE` (`false` for local HTTP)
- `/api/*` requests are proxied server-side to the backend — the browser never talks to FastAPI directly
- Useful scripts: `npm run build`, `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run gen:api`

### 4. Playwright E2E — `Project_Frontend_Test_Automation`

**Prerequisite:** backend (`:8000`) and PostgreSQL must be running — the suite seeds real data through the UI.

```bash
cd Project_Frontend_Test_Automation
npm install

npm run day1     # auth, users, menu permissions, categories, attributes, settings, payment methods
npm run day2     # products + FIFO stock layers
npm run day3     # customers + sales invoices (POS)
npm run day4     # payments, returns, expenses
npm run day5     # collections + dashboard/report reconciliation
npm run days     # all five days in sequence (~48 min)
```

- One headed Chromium window stays open across runs; close leftovers with `npm run browser:close`
- Specs read JSON fixtures from `data/day-*/` — see `data/README.md` for the 5-day demo story
- Do **not** click inside the automation browser window while a run is in progress

### 5. Backend API tests — `Project_BackEnd_Test_Automation`

```bash
cd Project_BackEnd_Test_Automation
npm install
npm test            # backend must be running on :8000
```

---

## Testing

| Suite | Command | Scope |
|---|---|---|
| Frontend unit | `cd Project_Frontend && npm run test:unit` | Vitest — helpers, routes, proxy rules |
| Frontend E2E | `cd Project_Frontend_Test_Automation && npm run days` | 155 Playwright tests, 5-day scenario |
| Backend API | `cd Project_BackEnd_Test_Automation && npm test` | Node runner against REST API |
| Backend pytest | `cd Project_Backend && venv\Scripts\python.exe -m pytest` | API/service tests (`test_binova` schema) |

All suites are idempotent — re-running creates no duplicates.

---

## Demo Credentials

The demo shop is **"Rahman General Store"** (Dhaka, Bangladesh), created by the automation fixtures:

| Role | Email | Password |
|---|---|---|
| Owner / Admin | `rahim@rahmangeneral.com` | `Rahim@2026` |

Plus 2 Managers (`karim@`, `nasrin@rahmangeneral.com`) and 2 Salesmen (`sumon@`, `faruk@rahmangeneral.com`) — full list in `Project_Frontend_Test_Automation/data/day-1/users.json`.

> These are **test/seed credentials only** — not real accounts.

---

## Project Structure

### `Project_Frontend/src`

```
src/
├── app/            # App Router: pages, layouts, API routes (/api/*), uploads proxy
├── features/       # Feature modules: server queries, client API calls, types, utils
├── components/     # ui/ (design system), layout/ (AppShell, Sidebar), shared/
├── hooks/          # useMutation, useUrlState, useDebounce, useDismiss, useModalA11y
├── lib/            # server/ (backend calls, session, auth), client/, format, utils
├── types/          # api.ts (generated from OpenAPI), common.ts
└── styles/         # theme.css — Tailwind v4 tokens, dark/light themes
```

### `Project_Backend/app`

```
app/
├── main.py         # FastAPI app entry, lifespan, OpenAPI description
├── api/v1/         # 16 versioned routers: auth, users, menus, settings,
│                   # categories, attributes, products, stock, customers,
│                   # invoices, payments, returns, expenses, dashboard, reports
├── core/           # config (pydantic-settings), database engine, security, errors
├── models/         # SQLAlchemy models (tenant, user, product, invoice, stock, …)
├── schemas/        # Pydantic request/response schemas (OpenAPI descriptions)
├── services/       # Business logic per domain
└── utils/
alembic/            # Migrations (versions/)
tests/              # pytest suite (api/, conftest, helpers)
app/.env            # LOCAL SECRETS — never commit/share
```

### `Project_Frontend_Test_Automation`

```
scripts/
├── day-1 … day-5/  # 18 spec files, one per feature area
└── lib/            # browser.js (shared CDP Chromium), human.js, app.js,
                    # data.js, fixture.js, close-browser.js
data/
├── day-1 … day-5/  # JSON fixtures driving every spec
└── README.md       # Fixture format & 5-day demo story
reports/            # FRONTEND_AUTOMATION_REPORT.md
.state/             # chrome-profile + browser.pid (gitignored)
```

---

## Documentation

- `Project_Backend/backend-structure.md` — backend architecture & folder guide
- `Project_Backend/backend-sprint-planning.md` — backend sprint plan (14 sprints, complete)
- `Project_Frontend/frontend-project-structure.md` — frontend architecture & conventions
- `Project_Frontend/frontend-sprint-planning.md` — frontend sprint plan
- `Project_Frontend_Test_Automation/frontend-test-automation-guide.md` — E2E guide & coverage map
- `Project_BackEnd_Test_Automation/backend-test-automation-guide.md` — API test guide
- `Project_Frontend_Test_Automation/data/README.md` — fixture format & demo story
- `Product_Engineering/` — feature planning, DB schema/ERD docs, user journeys, design-system prototype
- `database_erd/`, `database_flow_digram/` — interactive HTML diagrams

---

## Typical Local Workflow

```bash
# Terminal 1 — backend
cd Project_Backend
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — frontend
cd Project_Frontend && npm run dev        # http://localhost:3002

# Terminal 3 — full regression (optional)
cd Project_Frontend_Test_Automation && npm run days
```

---

## Security Notes

- `Project_Backend/app/.env` holds the DB password and JWT secret — keep it local; it is git-ignored.
- Frontend demo credentials above are seed data only.
- The browser never calls the backend directly: all API traffic goes through Next.js server routes with HttpOnly session cookies; the backend enforces JWT + tenant + menu-permission checks on every request.
- Security headers (`X-Frame-Options: DENY`, `nosniff`, etc.) are set in `next.config.ts`.
- In production (`APP_ENV=production`) Swagger/OpenAPI endpoints are disabled.
