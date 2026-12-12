# Binova

### Smart Business Management. Simplified.

<p align="center">
  <a href="https://github.com/zxrezwan"><strong>@zxrezwan</strong></a> ·
  <a href="https://github.com/zxrezwan/Binova"><strong>github.com/zxrezwan/Binova</strong></a>
</p>

**Binova** is a multi-tenant Point of Sale (POS) and shop-management system designed for Bangladeshi businesses. It provides an integrated platform to manage sales, products, inventory, customers, payments, returns, expenses, and business reports.

Built with **Next.js, React, FastAPI, and PostgreSQL**, Binova combines a modern Bengali-first user interface with a secure, scalable backend architecture.

The product interface is designed primarily for Bengali-speaking users, while the source code, comments, and technical documentation are maintained in English.

---

## ✨ Key Features

- **Multi-Tenant Architecture** — Separate business data and access control for each tenant.
- **Point of Sale (POS)** — Create and manage sales invoices.
- **Inventory Management** — Track stock and FIFO-based inventory layers.
- **Product Management** — Organize products, categories, and attributes.
- **Customer Management** — Maintain customer information and transaction history.
- **Customer Ledger** — Track outstanding balances and payment history.
- **Payment Management** — Record and manage customer payments.
- **Sales Returns** — Handle returned products and transactions.
- **Wastage Management** — Track inventory wastage.
- **Expense Tracking** — Record and monitor business expenses.
- **Business Reports** — Analyze sales, profit and loss, dues, stock, and expenses.
- **Role-Based Permissions** — Admin, Manager, and Salesman roles with menu-based access control.
- **Business Settings** — Manage shop information and application settings.
- **Excel & PDF Exports** — Export business data and reports.
- **Automated Testing** — Frontend unit tests, Playwright E2E tests, and backend API tests.

---

## 🏗️ System Architecture

Binova follows a separated frontend/backend architecture.

```text
                  ┌────────────────────────┐
                  │      Web Browser       │
                  │     localhost:3002     │
                  └───────────┬────────────┘
                              │
                  ┌───────────▼────────────┐
                  │    Next.js Frontend    │
                  │                        │
                  │  Dashboard              │
                  │  POS & Invoices         │
                  │  Products & Inventory  │
                  │  Customers & Ledger    │
                  │  Payments & Returns    │
                  │  Reports & Settings    │
                  └───────────┬────────────┘
                              │
                       HTTP /api/*
                              │
                  ┌───────────▼────────────┐
                  │     FastAPI Backend    │
                  │                        │
                  │  Authentication        │
                  │  JWT & OTP             │
                  │  Tenant Management    │
                  │  Business Logic        │
                  │  Permissions           │
                  │  REST API              │
                  └───────────┬────────────┘
                              │
                       SQLAlchemy 2
                              │
                  ┌───────────▼────────────┐
                  │      PostgreSQL        │
                  │                        │
                  │       Database         │
                  │        binova          │
                  └────────────────────────┘
```

### Request Flow

1. Users interact with the Next.js frontend.
2. Frontend requests are handled through Next.js server-side API routes.
3. Next.js forwards API requests to the FastAPI backend.
4. The backend validates authentication, tenant access, and permissions.
5. SQLAlchemy communicates with PostgreSQL.
6. The backend returns the response to the frontend through the Next.js server.

**Important:** The browser does not communicate directly with FastAPI. API traffic is proxied through Next.js server routes.

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js 15 | React framework |
| React 19 | UI development |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| Vitest | Unit testing |
| Playwright | End-to-end testing |

### Backend

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API framework |
| SQLAlchemy 2 | Async ORM |
| PostgreSQL | Relational database |
| Alembic | Database migrations |
| Pydantic | Data validation |
| Uvicorn | ASGI server |
| pytest | Backend testing |
| python-jose | JWT handling |
| Passlib / bcrypt | Password hashing |

### Testing & Automation

| Technology | Purpose |
|---|---|
| Playwright | Frontend E2E automation |
| Node.js | API test automation |
| Vitest | Frontend unit testing |
| pytest | Backend API and service testing |
| Chromium | Browser automation |

---

## 🔐 Authentication & Security

Binova implements a server-side authentication architecture with backend-enforced access control.

### Authentication Features

- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Password-reset OTP verification.
- Token blacklist on logout.
- HttpOnly session cookies.
- Tenant-aware authorization.
- Role-based menu permissions.

### Security Architecture

- Authentication is handled through Next.js server-side routes.
- Session cookies are configured as HttpOnly.
- JWT authentication is enforced by the backend.
- Tenant identity is resolved from the authenticated JWT.
- Cross-tenant resource access returns `404`.
- Backend menu-permission checks protect restricted operations.
- Security headers are configured in `next.config.ts`.
- Swagger/OpenAPI documentation is disabled in production.

**Never commit `.env` files, database passwords, JWT secrets, or other sensitive credentials.**

---

## 📁 Repository Structure

This repository contains multiple independent projects in a single Git repository. Each project manages its own dependencies.

```text
Binova/
│
├── Project_Frontend/
│   ├── src/
│   ├── public/
│   ├── tests/
│   ├── package.json
│   └── README.md
│
├── Project_Backend/
│   ├── app/
│   ├── alembic/
│   ├── tests/
│   ├── requirements.txt
│   └── backend-structure.md
│
├── Project_Frontend_Test_Automation/
│   ├── scripts/
│   ├── data/
│   ├── reports/
│   └── package.json
│
├── Project_BackEnd_Test_Automation/
│   ├── data/
│   ├── run.js
│   └── package.json
│
├── Product_Engineering/
│
├── database_erd/
│
├── database_flow_digram/
│
└── README.md
```

**Windows Note:** `Project_Frontend` is the canonical directory name. `Project_FrontEnd` refers to the same directory on case-insensitive Windows filesystems.

---

## ⚙️ Prerequisites

Make sure the following tools are installed:

| Requirement | Version |
|---|---|
| Node.js | 22 or higher |
| Python | 3.12 recommended |
| PostgreSQL | 12 or higher |
| npm | Compatible with Node.js |
| Chromium | For Playwright automation |

---

## 🚀 Installation & Setup

Follow these steps to run Binova locally.

### 1. Clone the Repository

```bash
git clone https://github.com/zxrezwan/Binova.git
cd Binova
```

### 2. Configure PostgreSQL

Create the database:

```sql
CREATE DATABASE binova;
```

Make sure PostgreSQL is running on:

```text
Host: localhost
Port: 5432
Database: binova
```

### 3. Backend Setup

Navigate to the backend directory:

```powershell
cd Project_Backend
```

Install dependencies if needed:

```powershell
venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create the environment configuration file:

```powershell
copy app\.env.example app\.env
```

Update `app/.env` with your local configuration.

Important environment variables:

```env
DATABASE_URL=
JWT_SECRET_KEY=
APP_ENV=development
APP_TIMEZONE=Asia/Dhaka
CORS_ORIGINS=
ACCESS_TOKEN_EXPIRE_MINUTES=
```

Configure SMTP and upload settings if required.

Apply database migrations:

```powershell
venv\Scripts\python.exe -m alembic upgrade head
```

Start the backend server:

```powershell
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

Swagger documentation:

```text
http://127.0.0.1:8000/docs
```

Swagger UI is disabled when `APP_ENV=production`.

### 4. Frontend Setup

Open another terminal:

```powershell
cd Project_Frontend
```

Install dependencies:

```bash
npm install
```

Create the local environment file if an example exists:

```powershell
copy .env.example .env.local
```

Configure the backend URL if necessary:

```env
BACKEND_API_URL=http://localhost:8000
SESSION_COOKIE_SECURE=false
```

Start the frontend:

```bash
npm run dev
```

Open Binova:

```text
http://localhost:3002
```

### 5. Generate API Types

The frontend supports type-safe API definitions generated from the backend OpenAPI specification.

```bash
npm run gen:api
```

Generated types are available in:

```text
src/types/api.ts
```

---

## 🧪 Testing

Binova includes multiple testing layers to verify application functionality.

### 1. Frontend Unit Tests

```bash
cd Project_Frontend
npm run test:unit
```

Uses Vitest to test helpers, routes, and proxy rules.

### 2. Frontend End-to-End Tests

```bash
cd Project_Frontend_Test_Automation
npm install
```

Run individual test scenarios:

```bash
npm run day1
npm run day2
npm run day3
npm run day4
npm run day5
```

Run the complete test suite:

```bash
npm run days
```

The five-day test scenario covers:

| Day | Test Coverage |
|---|---|
| Day 1 | Authentication, users, permissions, categories, attributes, settings, payment methods |
| Day 2 | Products and FIFO stock layers |
| Day 3 | Customers and POS sales invoices |
| Day 4 | Payments, returns, and expenses |
| Day 5 | Collections, dashboard, and report reconciliation |

**Latest documented full run: 155/155 tests passed.**

The automation suite uses a shared headed Chromium browser through CDP on port `9333`.

The backend and PostgreSQL must be running before executing the suite.

### 3. Backend API Tests

```bash
cd Project_BackEnd_Test_Automation
npm install
npm test
```

These tests communicate directly with the REST API.

### 4. Backend pytest Suite

```powershell
cd Project_Backend
venv\Scripts\python.exe -m pytest
```

The backend test suite uses a separate `test_binova` database schema.

---

## 👤 Accounts

### Super Admin

| Role | Email |
|---|---|
| Super Admin | rezwanislamraju143@gmail.com |

### Demo Account

The automation fixtures create a demo shop named **Rahman General Store**, located in Dhaka, Bangladesh.

| Role | Email | Password |
|---|---|---|
| Owner / Admin | rahim@rahmangeneral.com | Rahim@2026 |

Additional demo users include two Managers and two Salesmen.

Their credentials are available in:

```text
Project_Frontend_Test_Automation/data/day-1/users.json
```

**Note:** Demo credentials are for local testing and automation only. They are not real production accounts.

---

## 📚 Additional Documentation

Detailed technical documentation is maintained inside the repository.

| Documentation | Description |
|---|---|
| `Project_Backend/backend-structure.md` | Backend architecture and folder structure |
| `Project_Backend/backend-sprint-planning.md` | Backend development plan |
| `Project_Frontend/frontend-project-structure.md` | Frontend architecture and conventions |
| `Project_Frontend/frontend-sprint-planning.md` | Frontend development plan |
| `Project_Frontend_Test_Automation/frontend-test-automation-guide.md` | Frontend E2E testing guide |
| `Project_BackEnd_Test_Automation/backend-test-automation-guide.md` | Backend API testing guide |
| `Project_Frontend_Test_Automation/data/README.md` | Test fixtures and demo scenario |
| `Product_Engineering/` | Product planning, database schema, ERD, and user journeys |
| `database_erd/` | Interactive database ER diagram |
| `database_flow_digram/` | Interactive database flow diagram |

---

## 💻 Development Workflow

For normal local development, run the frontend and backend separately.

**Terminal 1 — Backend**

```powershell
cd Project_Backend
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 — Frontend**

```bash
cd Project_Frontend
npm run dev
```

**Terminal 3 — Full E2E Regression (Optional)**

```bash
cd Project_Frontend_Test_Automation
npm run days
```

---

## 🔒 Environment & Security Notes

- Keep `Project_Backend/app/.env` private.
- Never commit database passwords, JWT secrets, or SMTP credentials.
- Use strong and unique secrets in production.
- Demo credentials are intended for testing only.
- Configure secure cookies appropriately for HTTPS deployments.
- The backend enforces JWT authentication, tenant isolation, and menu permissions.
- The browser communicates with FastAPI through Next.js server-side routes.
- Production deployments disable Swagger/OpenAPI endpoints.

---

## 🎯 Project Goals

Binova aims to simplify everyday business operations by bringing sales, inventory, customer management, payments, and reporting into one integrated platform.

Its architecture focuses on:

- Maintainable frontend and backend separation.
- Secure multi-tenant data isolation.
- Reliable inventory and financial workflows.
- Bengali-first usability.
- Automated testing and regression coverage.
- Extensible architecture for future business features.

---

## 📌 Project Information

**Project:** Binova  
**Category:** Multi-Tenant POS & Shop Management System  
**Frontend:** Next.js 15 + React 19 + TypeScript  
**Backend:** FastAPI + SQLAlchemy 2  
**Database:** PostgreSQL  
**Timezone:** Asia/Dhaka  
**Primary Market:** Bangladesh

---

<p align="center">
  <strong>Binova — Run Your Business Smarter.</strong>
  <br />
  Built with ❤️ for Bangladeshi Businesses.
</p>
