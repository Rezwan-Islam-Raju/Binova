# Backend Project Structure

> Stack: FastAPI · SQLAlchemy · Alembic · PostgreSQL

## Folder List

```
app/
├── core/
├── api/
├── models/
├── schemas/
├── services/
└── utils/
```

| # | Folder | Purpose |
|---|---|---|
| 1 | `core/` | App-wide configuration, settings, database connection, and security |
| 2 | `api/` | Versioned routes (v1, v2) and common dependencies; only takes requests and returns responses — no business logic |
| 3 | `models/` | SQLAlchemy models (Python classes) for every database table: columns, constraints, and relationships |
| 4 | `schemas/` | Pydantic models: request payload validation and response formatting |
| 5 | `services/` | All business logic and database queries; the single source of truth for business rules |
| 6 | `utils/` | Small reusable helper functions: email, file upload, PDF, Excel, money formatting |

---

## Folder Details

### 1. `core/`

The foundation of the whole app. Every other folder takes config, database sessions, and security functions from here.

| Task | Description |
|---|---|
| Environments | Separates Local, Staging, and Production |
| Environment variables | Reads values from `.env` (database URL, JWT secret, mail settings, etc.) |
| App settings | App name, version, CORS, token expiry, OTP expiry, etc. |
| Database connection | Creates the SQLAlchemy async engine and session; provides an async session per request |
| Passwords | Hashing passwords and verifying them |
| JWT | Creating (encode) and reading (decode) tokens, verifying expiry |
| Security utilities | Hashing OTPs, token blacklist checks, etc. |

Possible files:

```
core/
├── config.py      # environment, .env, app settings
├── database.py    # engine, session
└── security.py    # password hashing, JWT encode/decode, OTP hash
```

### 2. `api/`

All of the app's API routes, organized cleanly and readably.

**Key rule:** there is **no business logic here**. Each endpoint function only:

1. Takes the request (input, path/query parameters, dependencies)
2. Calls the relevant function from `services/`
3. Returns the response

| Task | Description |
|---|---|
| Version control | API routes separated by version: `v1/`, and `v2/` later if needed |
| One file per feature | One file per feature, named after the feature; it contains only that feature's endpoint functions |
| Common dependencies (`deps.py`) | Middleware-like dependencies used repeatedly: database session, current user (from JWT), admin check, etc. Routes import the dependencies they need from here |

Possible files (by feature-planning module):

```
api/
├── deps.py                  # get_db, get_current_user, require_admin ...
└── v1/
    ├── router.py            # combines all v1 routers
    ├── auth.py              # Module 1: registration, login, logout, OTP
    ├── users.py             # Module 2: my profile, user list, status
    ├── menus.py             # Module 3: menu list, user menus, default menus
    ├── business_settings.py # Module 4
    ├── attributes.py        # Module 5: color, unit, size, weight
    ├── categories.py        # Module 6
    ├── products.py          # Module 7
    ├── stock.py             # Module 8
    ├── customers.py         # Module 9
    ├── invoices.py          # Module 10
    ├── payments.py          # Module 11
    ├── returns.py           # Module 12
    ├── expenses.py          # Module 13
    ├── dashboard.py         # Module 14
    └── reports.py           # Module 15
```

### 3. `models/`

Which Python class represents which database table lives here — i.e. SQLAlchemy models.

| Task | Description |
|---|---|
| Table definitions | One SQLAlchemy model class per table: columns, data types, `NOT NULL`, `DEFAULT`, `UNIQUE`, `CHECK`, indexes |
| Relationships | `ForeignKey` and `relationship()` enforce the table relationships (per the ERD; `ON DELETE CASCADE / RESTRICT`) |
| Schema consistency | Models must match [Data Schame Defination With SQL.md](../Product_Engineering/Data%20Schame%20Defination%20With%20SQL.md) exactly |
| ORM features | `created_at` / `updated_at` (`server_default=func.now()`, `onupdate=func.now()`) live in one common base/mixin so they are not repeated in every model |

**What does NOT belong here:** anything Alembic-related (migration files, `env.py`). Alembic gets its own `alembic/` folder at the project root, which reads these models to generate migrations.

Possible files (one file per module's tables):

```
models/
├── __init__.py              # imports all models (so Alembic finds every table)
├── base.py                  # Base, TimestampMixin (created_at, updated_at)
├── tenant.py                # tenants
├── user.py                  # users, password_reset_otps, token_blacklist
├── menu.py                  # menus, user_menus, role_default_menus
├── business_settings.py     # business_settings
├── attribute.py             # colors, units, sizes, weights
├── category.py              # categories
├── product.py               # products
├── stock.py                 # stock_layers
├── customer.py              # customers
├── invoice.py               # sales_invoices, sales_invoice_items, invoice_item_stock_allocations
├── payment.py               # payment_methods, customer_payments
├── sales_return.py          # sales_returns, sales_return_items
└── expense.py               # expense_categories, expenses
```

### 4. `schemas/`

Pydantic models. Both what data comes in and what data goes out of the API are controlled from here.

| Task | Description |
|---|---|
| Incoming data validation | Validates request payloads: types, required fields, length, email format, whether numbers are above zero, etc. Bad data is stopped before it reaches `services/` |
| Request schemas | A separate input schema per operation, e.g. `ProductCreate`, `ProductUpdate` |
| Response schemas | Controls API output: which fields are returned and which are not (e.g. `password_hash` is never returned) |
| Response format | A consistent format for all APIs, e.g. pagination info with lists, a uniform error message style |
| Strict typing | A specific type for every field, so the frontend knows exactly what shape each piece of data will have (frontend safety) |

Possible files (mirroring `models/`, by module):

```
schemas/
├── common.py                # pagination, common response & error formats
├── auth.py                  # RegisterRequest, LoginRequest, TokenResponse, OtpVerify ...
├── user.py                  # UserCreate, UserUpdate, UserResponse ...
├── menu.py
├── business_settings.py
├── attribute.py
├── category.py
├── product.py               # ProductCreate, ProductUpdate, ProductResponse ...
├── stock.py
├── customer.py
├── invoice.py
├── payment.py
├── sales_return.py
├── expense.py
├── dashboard.py
└── report.py
```

### 5. `services/`

The **single source of truth** for business logic. The same logic is never written in multiple places in the project; where needed, the functions here are called.

| Task | Description |
|---|---|
| One file per feature | One Python file per feature; inside it, all of that feature's business-logic functions |
| Parameterized functions | Functions take input as parameters (session, tenant, data), so the same function can be reused across multiple API endpoints |
| Business rules | Every rule from feature planning, e.g.: older layers first in FIFO, a sold layer cannot be edited/deleted, no payments on draft invoices, no product deletion while stock or sales exist, Due & Refund math |
| Database queries | All reads/writes via SQLAlchemy (select, insert, update, delete), every query filtered by `tenant_id` |

**Who calls whom:** `api/` → `services/` → `models/`. `api/` never queries the database directly, and `services/` never deals with HTTP requests or responses.

Possible files:

```
services/
├── auth_service.py              # registration (tenant, Admin, Walk-in, default menus), login, logout, OTP
├── user_service.py
├── menu_service.py
├── business_settings_service.py
├── attribute_service.py
├── category_service.py
├── product_service.py           # code auto-generation, delete protection
├── stock_service.py             # FIFO layer creation & allocation
├── customer_service.py          # Total Sale / Paid / Due updates
├── invoice_service.py           # math (Sub Total → Grand Total → Due), Draft → Completed
├── payment_service.py
├── return_service.py            # Restock, Wastage loss, Due adjustment, Refund
├── expense_service.py
├── dashboard_service.py
└── report_service.py
```

### 6. `utils/`

Small, lightweight, shareable functions. Usable from `services/`, `api/`, or anywhere else, so the same code is not written repeatedly.

| Task | Description |
|---|---|
| Email | Sending emails (e.g. the 4-digit OTP); heavy work runs as a Python background job |
| File upload | Saving logos, category and product images; type & size validation |
| PDF | Generating invoice PDFs (Standard and Thermal) |
| Excel | Exporting reports to Excel files |
| Money format | Formatting money amounts and keeping decimals correct (per Currency Code) |

**Rule:** no business rules in `utils/`, and it generally does not query the database either. If a function needs a business rule, it belongs in `services/`.

Possible files:

```
utils/
├── email.py          # sending email (OTP etc.)
├── file_upload.py    # saving images, type/size validation
├── pdf.py            # invoice PDF
├── excel.py          # report export
└── money.py          # money formatting, rounding
```

---

## Summary: Where Each Task Lives

```
Request → api/ (routes, deps) → schemas/ (validation)
        → services/ (business logic) → models/ (tables) → PostgreSQL
Everyone uses: core/ (config, DB, security) · utils/ (helpers)
```

---

## Final File & Folder Hierarchy

```
Project_Backend/
├── app/                                 # all application code
│   ├── __init__.py
│   ├── main.py                          # creates the FastAPI app, middleware, mounts the v1 router
│   │
│   ├── core/                            # config, database connection, security
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── errors.py                    # common error format & handlers, AppError
│   │   └── security.py
│   │
│   ├── api/                             # routes (requests & responses only)
│   │   ├── __init__.py
│   │   ├── deps.py                      # get_db, get_current_user, require_admin
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py
│   │       ├── auth.py
│   │       ├── users.py
│   │       ├── menus.py
│   │       ├── business_settings.py
│   │       ├── attributes.py
│   │       ├── categories.py
│   │       ├── products.py
│   │       ├── stock.py
│   │       ├── customers.py
│   │       ├── invoices.py
│   │       ├── payments.py
│   │       ├── returns.py
│   │       ├── expenses.py
│   │       ├── dashboard.py
│   │       └── reports.py
│   │
│   ├── models/                          # SQLAlchemy models (tables)
│   │   ├── __init__.py
│   │   ├── base.py
│   │   ├── tenant.py
│   │   ├── user.py
│   │   ├── menu.py
│   │   ├── business_settings.py
│   │   ├── attribute.py
│   │   ├── category.py
│   │   ├── product.py
│   │   ├── stock.py
│   │   ├── customer.py
│   │   ├── invoice.py
│   │   ├── payment.py
│   │   ├── sales_return.py
│   │   └── expense.py
│   │
│   ├── schemas/                         # Pydantic request & response schemas
│   │   ├── __init__.py
│   │   ├── common.py
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── menu.py
│   │   ├── business_settings.py
│   │   ├── attribute.py
│   │   ├── category.py
│   │   ├── product.py
│   │   ├── stock.py
│   │   ├── customer.py
│   │   ├── invoice.py
│   │   ├── payment.py
│   │   ├── sales_return.py
│   │   ├── expense.py
│   │   ├── dashboard.py
│   │   └── report.py
│   │
│   ├── services/                        # business logic & database queries
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── menu_service.py
│   │   ├── business_settings_service.py
│   │   ├── attribute_service.py
│   │   ├── category_service.py
│   │   ├── product_service.py
│   │   ├── stock_service.py
│   │   ├── customer_service.py
│   │   ├── invoice_service.py
│   │   ├── payment_service.py
│   │   ├── return_service.py
│   │   ├── expense_service.py
│   │   ├── common.py                    # pagination, code numbers (PRD-0001), get_or_404
│   │   ├── analytics.py                 # shared dashboard & report math (Revenue, COGS, profit)
│   │   ├── dashboard_service.py
│   │   └── report_service.py
│   │
│   └── utils/                           # small helper functions
│       ├── __init__.py
│       ├── email.py
│       ├── file_upload.py
│       ├── pdf.py
│       ├── excel.py
│       ├── money.py
│       └── dates.py                     # "today" in Asia/Dhaka and report periods
│
├── alembic/                             # database migrations
│   ├── env.py                           # reads all models from app.models
│   ├── script.py.mako
│   └── versions/                        # one file per migration
│
├── tests/                               # test automation
│   ├── __init__.py
│   ├── conftest.py                      # test database, test client
│   └── api/
│       └── v1/                          # tests by feature (test_auth.py, test_products.py ...)
│
├── docs/                                # backend documentation
│   ├── README.md
│   ├── setup.md                         # running locally, tests, and production
│   ├── environment.md                   # all environment variables
│   ├── api-guide.md                     # API rules and frontend handover
│   └── openapi.json                     # the full API spec
│
├── scripts/
│   └── smoke_test.py                    # verifies the whole business flow against a running server
│
├── uploads/                             # uploaded logos & images (never committed to git)
├── docker/                              # Docker files (see the "Docker Setup" section below)
│   ├── Dockerfile
│   └── entrypoint.sh
│
├── docker-compose.yml                   # runs the api + db services together
├── docker-compose.prod.yml              # production: no code mount, DB port closed, multiple workers
├── .dockerignore                        # what is not copied into the image
├── alembic.ini                          # Alembic config
├── pytest.ini                           # test settings
├── .coveragerc                          # coverage report settings
├── .env.example                         # sample of required environment variables
├── .gitignore                           # excludes .env, uploads/, __pycache__, etc.
└── requirements.txt                     # FastAPI, SQLAlchemy asyncio, Alembic, asyncpg, Pydantic, etc.
```

---

## Docker Setup

### Which File Is Where

| File | Location | Purpose |
|---|---|---|
| `Dockerfile` | `docker/` | Builds the FastAPI app image |
| `entrypoint.sh` | `docker/` | On container start: migrations first, then the server |
| `docker-compose.yml` | project root | Runs the `api` and `db` (PostgreSQL) services together |
| `.dockerignore` | project root | Files that are not copied into the image |
| `.env` / `.env.example` | project root | Environment variables (`.env` never goes into git) |

### Services

| Service | Image | Port | Purpose |
|---|---|---|---|
| `api` | built from `docker/Dockerfile` (Python 3.12) | `8000` | FastAPI app (Uvicorn) |
| `db` | `postgres:16-alpine` | `5432` inside, `5433` from Mac | PostgreSQL database |

- Heavy work like email runs via FastAPI's built-in Python background jobs, so no separate worker container is needed.
- `api` only starts after `db` is fully up (healthy).
- Database data lives in the `postgres_data` volume, so deleting the container does not lose data.
- Uploaded images live in the `uploads/` folder, which is shared with the container.

### Differences by Environment

| Aspect | Local | Staging / Production |
|---|---|---|
| `APP_ENV` | `local` | `staging` / `production` |
| Auto-reload on code change | Yes (`--reload`, code mounted as a volume) | No |
| Uvicorn workers | 1 | multiple (`--workers`) |
| `db` port exposed | Yes (to inspect with DB tools) | No |
| `.env` | copied from `.env.example` | separate secret values on the server |

### `docker/Dockerfile`

```dockerfile
FROM python:3.12-slim

# Python logs show up immediately; no .pyc files are created
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /code

# Install only requirements first, so changing code does not reinstall packages (fast builds)
COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY . .

# Run as a dedicated non-root user (security)
RUN useradd --create-home appuser \
    && mkdir -p /code/uploads \
    && chown -R appuser:appuser /code \
    && chmod +x docker/entrypoint.sh
USER appuser

EXPOSE 8000

ENTRYPOINT ["docker/entrypoint.sh"]
```

### `docker/entrypoint.sh`

```sh
#!/bin/sh
set -e

# 1. Bring the database migrations up to date
alembic upgrade head

# 2. Start the server: auto-reload locally, multiple workers elsewhere
if [ "$APP_ENV" = "local" ]; then
    exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
else
    exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers "${UVICORN_WORKERS:-2}"
fi
```

### `docker-compose.yml`

```yaml
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "${DB_HOST_PORT:-5433}:5432"   # local only; 5433 avoids clashing with another PostgreSQL on the Mac
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 10

  api:
    build:
      context: .
      dockerfile: docker/Dockerfile
    restart: unless-stopped
    env_file: .env
    ports:
      - "8000:8000"
    volumes:
      - ./app:/code/app        # local: reload immediately on code changes
      - ./alembic:/code/alembic
      - ./uploads:/code/uploads
    depends_on:
      db:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]
      interval: 15s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

> `app/main.py` needs a small `GET /health` endpoint for the `api` healthcheck.

### `.dockerignore`

```
.git
.env
__pycache__/
*.pyc
.pytest_cache/
.venv/
venv/
uploads/
docs/
```

### `.env.example`

```env
# ---------- App ----------
APP_ENV=local                       # local | staging | production
APP_NAME=Binova API
CORS_ORIGINS=http://localhost:3000  # frontend (Next.js) address
UVICORN_WORKERS=2

# ---------- Database ----------
POSTGRES_USER=binova
POSTGRES_PASSWORD=change-me
POSTGRES_DB=binova
# Inside the container, the host name is "db"
DATABASE_URL=postgresql+asyncpg://binova:change-me@db:5432/binova

# ---------- Security ----------
JWT_SECRET_KEY=change-me-to-a-long-random-string
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
OTP_EXPIRE_MINUTES=10
OTP_MAX_ATTEMPTS=5

# ---------- Email (sending OTP) ----------
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=no-reply@binova.app

# ---------- Uploads ----------
UPLOAD_DIR=uploads
MAX_UPLOAD_SIZE_MB=2
```

### Run Commands

```bash
cp .env.example .env                          # first time
docker compose up --build                     # build and start
docker compose exec api alembic revision --autogenerate -m "message"   # new migration
docker compose exec api pytest                # tests
docker compose down                           # stop (data is kept)
```

Once the API is up: `http://localhost:8000/docs` (FastAPI's Swagger documentation)

---

## API List

### General Rules

| Aspect | Rule |
|---|---|
| Base URL | Every endpoint starts with `/api/v1` (omitted in the tables below) |
| Authentication | `Authorization: Bearer <JWT>` header; the token blacklist is checked on every request |
| Tenant | `tenant_id` is never taken from the request; it always comes from the logged-in user's JWT |
| List APIs | `page`, `per_page`, `search` query parameters; the response has `items` + pagination info |
| Date filters | `from`, `to` (YYYY-MM-DD) or `period` = `today` / `week` / `month` |
| Error codes | `400` bad request · `401` not logged in · `403` no permission · `404` not found · `409` blocked by a business rule (e.g. deleting a product that has stock) · `422` validation error |

**Meaning of the Access column:**
- **Public:** no login required
- **Auth:** any logged-in user
- **Menu:** login + access to that menu (`user_menus`)
- **Admin:** only the tenant's own Admin

### System — `main.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/health` | Whether the server is up (Docker healthcheck) | Public |

### Module 1: Authentication — `auth.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/auth/register` | Register with Name, Email, Password. Creates at once: tenant, Admin user, business settings, Walk-in Customer, Admin's default menus | Public |
| POST | `/auth/login` | Verify Email & Password, reject if Inactive; returns JWT | Public |
| POST | `/auth/logout` | Adds the token's `jti` to the blacklist | Auth |
| GET | `/auth/me` | Logged-in user's info, role and menu list (the frontend sidebar reads this) | Auth |
| POST | `/auth/forgot-password` | Takes an Email and sends a 4-digit OTP (background job) | Public |
| POST | `/auth/verify-otp` | Verifies the OTP (expiry, attempt count); on success returns a short-lived reset token | Public |
| POST | `/auth/reset-password` | reset token + new password; sets OTP `used_at` | Public |

### Module 2: Users & Roles — `users.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/users/me` | View my profile | Auth |
| PATCH | `/users/me` | Update profile (Email cannot be changed) | Auth |
| POST | `/users/me/change-password` | Set a new password with the current password | Auth |
| GET | `/users` | User list (filters: role, status, search) | Admin |
| POST | `/users` | Create a new user; copies the role's default menus | Admin |
| GET | `/users/{id}` | One user's info | Admin |
| PATCH | `/users/{id}` | Update name and role | Admin |
| PATCH | `/users/{id}/status` | Set Active / Inactive | Admin |
| DELETE | `/users/{id}` | Delete a user (not yourself) | Admin |
| GET | `/roles` | List of the three roles (Admin, Manager, Salesman) | Auth |

### Module 3: Menu Permissions — `menus.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/menus` | All system menus (parent-sub menu tree) | Admin |
| GET | `/users/{id}/menus` | One user's menu access | Admin |
| PUT | `/users/{id}/menus` | Replace and save a user's full menu list | Admin |
| GET | `/role-default-menus/{role}` | A role's default menus | Admin |

### Module 4: Business Settings — `business_settings.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/business-settings` | Tenant settings (name, VAT %, Lowest Quantity, Currency, Invoice Type) | Auth |
| PUT | `/business-settings` | Update settings | Admin |
| POST | `/business-settings/logo` | Upload logo | Admin |
| DELETE | `/business-settings/logo` | Remove logo | Admin |

### Module 5: Product Attributes — `attributes.py`

> `{type}` = `colors` / `units` / `sizes` / `weights`. All four share the same API.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/attributes/{type}` | List | Menu |
| POST | `/attributes/{type}` | Create new (case-insensitively unique name, else `409`) | Menu |
| PATCH | `/attributes/{type}/{id}` | Update name | Menu |
| DELETE | `/attributes/{type}/{id}` | Delete (returns `409` if used by a product) | Menu |

### Module 6: Categories — `categories.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/categories` | List, ordered by `position` | Menu |
| POST | `/categories` | New category | Menu |
| GET | `/categories/{id}` | One category | Menu |
| PATCH | `/categories/{id}` | Update name | Menu |
| DELETE | `/categories/{id}` | Delete (returns `409` if it has products) | Menu |
| POST | `/categories/{id}/image` | Upload image (optional) | Menu |
| DELETE | `/categories/{id}/image` | Remove image | Menu |
| PUT | `/categories/reorder` | Save the new order after drag & drop (list of `id`s) | Menu |

### Module 7: Products — `products.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/products` | List (filters: category, status, search, low_stock), with current stock | Menu (Products **or** Sales invoices: salespeople look up products for invoices) |
| POST | `/products` | New product; code auto-generated | Menu |
| GET | `/products/{id}` | One product | Menu |
| PATCH | `/products/{id}` | Update name, category, attributes, Sales Price | Menu |
| PATCH | `/products/{id}/status` | Active / Inactive | Menu |
| DELETE | `/products/{id}` | Delete (returns `409` if it has stock or sales history) | Menu |
| POST | `/products/{id}/image` | Upload image (optional) | Menu |
| DELETE | `/products/{id}/image` | Remove image | Menu |
| PUT | `/products/reorder` | Save the new order after drag & drop | Menu |

### Module 8: Stock (FIFO) — `stock.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/stock` | Current stock per product (sum of layer `remaining_quantity`) | Menu |
| GET | `/stock/low` | Products at or below Lowest Quantity | Menu |
| GET | `/stock/layers` | Stock history / Stock In (filters: product, date) | Menu |
| POST | `/stock/layers` | New stock layer (Product, Purchase Unit Cost, Quantity, Stock Date) | Menu |
| GET | `/stock/layers/{id}` | One layer | Menu |
| PATCH | `/stock/layers/{id}` | Update layer (returns `409` once sales have started) | Menu |
| DELETE | `/stock/layers/{id}` | Delete layer (returns `409` once sales have started) | Menu |

### Module 9: Customers — `customers.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/customers` | List (search: name, phone), with Total Sale / Paid / Due | Menu |
| POST | `/customers` | New customer | Menu |
| GET | `/customers/{id}` | One customer | Menu |
| PATCH | `/customers/{id}` | Update name, phone | Menu |
| DELETE | `/customers/{id}` | Delete (returns `409` for Walk-in or if it has invoices) | Menu |
| GET | `/customers/due` | Customers with Due, highest first | Menu |
| GET | `/customers/{id}/invoices` | All of a customer's invoices | Menu |
| GET | `/customers/{id}/payments` | Customer payment history | Menu |

### Module 10: Sales Invoices — `invoices.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/invoices` | List (filters: status, payment_status, customer, date) | Menu (Sales invoices **or** Returns: pick an invoice for a return) |
| POST | `/invoices/preview` | Given lines, returns Sub Total → Taxable → VAT → Grand Total math; nothing is saved | Menu |
| POST | `/invoices` | New Draft invoice (customer, lines, discount); all math on the backend | Menu |
| GET | `/invoices/{id}` | One invoice, with lines, payments and returns | Menu |
| PATCH | `/invoices/{id}` | Update a Draft invoice, recalculate (returns `409` if Completed) | Menu |
| DELETE | `/invoices/{id}` | Delete a Draft invoice (returns `409` if Completed) | Menu |
| POST | `/invoices/{id}/complete` | Draft → Completed: allocates FIFO stock, returns `409` if stock is short, updates customer totals | Menu |
| GET | `/invoices/{id}/pdf` | Invoice PDF (Standard / Thermal, per business settings) | Menu |

### Module 11: Customer Payments — `payments.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/payment-methods` | Payment method list | Auth |
| POST | `/payment-methods` | New method (case-insensitively unique name) | Admin |
| PATCH | `/payment-methods/{id}` | Name, Active / Inactive | Admin |
| DELETE | `/payment-methods/{id}` | Delete (returns `409` if in use) | Admin |
| GET | `/payments` | Payment list (filters: customer, invoice, method, date) | Menu |
| POST | `/payments` | Payment against an invoice; only on Completed / Returned invoices, same customer, not above Due; updates invoice & customer math | Menu |
| GET | `/payments/{id}` | One payment | Menu |
| PATCH | `/payments/{id}` | Update payment, recalculate | Menu |
| DELETE | `/payments/{id}` | Delete payment, recalculate | Menu |

### Module 12: Sales Returns & Wastage — `returns.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/invoices/{id}/returnable-items` | Which lines of an invoice can still be returned and in what quantity | Menu |
| POST | `/returns/preview` | Money math for a return without saving: per-line return value, how much comes off Due, how much is Refund (the frontend's return summary; the frontend does not add money itself) | Menu |
| POST | `/returns` | Create a return: items, quantities, Restock / Wastage; Restock goes back to stock, Wastage counts as loss, Due adjusted, excess becomes a Refund | Menu |
| GET | `/returns` | Return list (filters: customer, invoice, date) | Menu |
| GET | `/returns/{id}` | One return, with items | Menu |
| GET | `/wastage` | Wastage list and loss amounts (date filter) | Menu |

### Module 13: Expenses — `expenses.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/expense-categories` | List, ordered by `position` | Menu |
| POST | `/expense-categories` | New category (unique name) | Menu |
| PATCH | `/expense-categories/{id}` | Name, Active / Inactive | Menu |
| DELETE | `/expense-categories/{id}` | Delete (returns `409` if it has expenses) | Menu |
| PUT | `/expense-categories/reorder` | Save new order | Menu |
| GET | `/expenses` | Expense list (filters: date, category) | Menu |
| POST | `/expenses` | New expense (not on an Inactive category) | Menu |
| GET | `/expenses/{id}` | One expense | Menu |
| PATCH | `/expenses/{id}` | Update expense | Menu |
| DELETE | `/expenses/{id}` | Delete expense | Menu |

### Module 14: Dashboard — `dashboard.py`

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/dashboard/summary?period=` | Sales, Profit, VAT, Due, Expense, Return, Wastage, Completed & Draft invoice counts, customer count | Menu |
| GET | `/dashboard/low-stock` | Low stock (max 10) | Menu |
| GET | `/dashboard/recent-invoices` | Latest 10 invoices | Menu |
| GET | `/dashboard/due-customers` | Due customers (max 10) | Menu |
| GET | `/dashboard/recent-expenses` | Latest 10 expenses | Menu |

### Module 15: Reports — `reports.py`

> All of them take a date filter: `period` = `last_7_days` / `last_30_days` / `this_month`, or `from` + `to`. Add `?format=excel` for an Excel file.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/reports/sales` | Sales report | Menu |
| GET | `/reports/profit-loss` | Profit & loss (FIFO COGS, expenses, returns, wastage) | Menu |
| GET | `/reports/due` | Customer due report | Menu |
| GET | `/reports/stock` | Stock report per product | Menu |
| GET | `/reports/expenses` | Expense report | Menu |

**Total:** 105 endpoints (the 4 `attributes` endpoints work for all four attribute types; `/returns/preview` was added in frontend sprint 11).

> **Assumptions:** invoices are always created as Draft and payments are taken after `/complete`; Restock items return to their original FIFO layer; once a return is created it cannot be edited or deleted. These may change based on answers to the open questions in feature planning.
