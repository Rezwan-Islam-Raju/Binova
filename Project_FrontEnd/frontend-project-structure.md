# Frontend Project Structure

> Stack: Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Docker
> Design: `Product_Engineering/Binova_Front_End_Design_System` (tokens, components, and layouts come from there)

---

## 1. The three core rules

| # | Rule | Meaning |
|---|---|---|
| 1 | **Feature-driven** | Each feature (product, invoice, return …) keeps its own components, data fetching, API calls, and types in one folder: `src/features/<feature>/`. Changing a feature means working in a single folder |
| 2 | **Common components stay separate** | What is needed by multiple features (button, table, modal, search box, date filter …) lives in `src/components/`, and knows nothing about any feature. A feature's components are not reusable — they are only used inside their own feature |
| 3 | **The browser never talks to FastAPI** | Reads happen in Server Components; data flows to Client Components via props. POST / PUT / PATCH / DELETE go from the browser to Next.js's own API (`/api/...`), which forwards them to the FastAPI server. The backend URL and JWT token never appear in browser code, the network tab, or cookie JavaScript |

---

## 2. How data flows

### 2.1 Reading (GET): Server Component → props → Client Component

```
Browser ──(page request /products?page=2&search=rice)──▶ Next.js server
                                                        │
                       app/(app)/products/page.tsx  (Server Component)
                                                        │  features/products/server/queries.ts
                                                        │  backendFetch("/products?page=2&search=rice")
                                                        │  token from cookie → Authorization: Bearer …
                                                        ▼
                                                 FastAPI (http://api:8000/api/v1)
                                                        │
                       ◀──── HTML + props (data only) ──┘
              ProductsView (Client Component) props: { products, meta, categories }
```

- **The page (`page.tsx`) is a Server Component**: it reads `searchParams`, fetches data via the feature's `server/queries.ts`, then passes props to the feature's main component.
- **Search, filters, and pagination live in the URL.** The client only changes the URL (`router.push('?page=3')`), and the server refetches. Sharing the link or refreshing keeps the same state.
- Independent parts of the same page (e.g. dashboard KPIs, low stock, recent invoices) are fetched together with `Promise.all`, or streamed via separate `<Suspense>` blocks.
- While loading, `loading.tsx` shows the design system's Skeleton.

### 2.2 Mutating (POST / PUT / PATCH / DELETE): Client → Next.js API → FastAPI

```
ProductForm (Client) ──fetch POST /api/products {name, …}──▶ app/api/[...path]/route.ts  (Next.js server)
                                                              │  Origin check, method check
                                                              │  token from cookie → Bearer
                                                              ▼
                                                       FastAPI POST /api/v1/products
                                                              │
ProductForm ◀──── same status & body (success or {"error": …}) ┘
   │
   ├─ success: toast, close modal, router.refresh() → Server Component refetches
   └─ 422: errors shown under form fields from details; 409: message in a toast
```

- The browser's network tab only shows `/api/products`, which is Next.js's own address.
- On success, `router.refresh()`. This reruns the Server Components without a full page reload and updates the list.
- The backend error format (`{"error": {"code", "message", "details"}}`) reaches the client as-is, so the error display rule is the same everywhere.

### 2.3 Login & token

```
LoginForm ──POST /api/auth/login {email, password}──▶ app/api/auth/login/route.ts
                                                      │  FastAPI /auth/login → access_token
                                                      │  Set-Cookie: sb_session=<JWT>; HttpOnly; Secure; SameSite=Lax; Max-Age=expires_in
LoginForm ◀── {user} (without token) ──────────────────┘   → router.replace('/dashboard')
```

| Topic | Rule |
|---|---|
| Where the token lives | Only in an `HttpOnly` cookie. JavaScript (`document.cookie`) cannot read it, never in `localStorage` |
| Who reads the token | Only server-side code: `lib/server/session.ts` |
| Entering without login | `middleware.ts`: if there is no cookie it redirects to `/login?next=/products` |
| Expired token / logged-out token | When FastAPI returns 401 on the server, redirect to `/login?session=expired`; middleware deletes the cookie there |
| Logout | `POST /api/auth/logout` → blacklist the token on FastAPI, delete the cookie |
| Password reset | On a correct OTP, `reset_token` also goes into an HttpOnly cookie (`sb_reset`, only on the `/api/auth/reset-password` path); the browser only knows its expiry |
| Return after login | `?next=` only accepts a relative path on our own site (if `//evil.com` or `/api/...`, go to `/dashboard`) |
| Menu permissions | `(app)/layout.tsx` calls `GET /auth/me` on the server → the sidebar shows only allowed menus. Each page starts with `requireMenu('Products')`; without permission it redirects to `/forbidden`. Real security lives in the backend — this is UI only |

### 2.4 Files: images, PDF, Excel

| Task | Path |
|---|---|
| Showing logo / product / category images | `app/uploads/[...path]/route.ts`: the server itself fetches from the backend and serves it (GET only, images only, `..` cancelled) — the browser only sees `/uploads/...`. Not a `next.config` rewrite, because a rewrite bakes in the address at build time; a route handler reads env at runtime, so the same Docker image works everywhere |
| Image upload | Client sends `multipart/form-data` → `POST /api/products/12/image` → the proxy forwards the same body to FastAPI |
| Invoice PDF, report Excel | `GET /api/invoices/12/pdf`, `GET /api/reports/sales?format=excel` → the proxy streams the file with the `Content-Disposition` header. Works with `<a href>` or a new tab because the cookie goes automatically |

### 2.5 When the client needs a GET: that also goes through a Next.js API route

> **Unbreakable rule:** the browser never, under any circumstances, sends a request directly to FastAPI: not GET, not POST, not file downloads, not images, nothing.
> The browser only knows its own site's `/api/...`. FastAPI's host, port, and `/api/v1` are known only to the Next.js server.

Most GETs happen in Server Components (2.1). But in some places data is needed right away based on the user's type or choice, unknown at page load.

That GET also goes from the browser to a Next.js API route, which forwards it to FastAPI on the server — same as a mutation:

```
InvoiceEditor (Client) ──GET /api/products?search=rice──▶ app/api/[...path]/route.ts (Next.js server)
                                                         │  is it in the GET allow-list, token from cookie
                                                         ▼
                                                  FastAPI GET /api/v1/products?search=rice
InvoiceEditor ◀──── data only (JSON) ────────────────────┘
```

| Place | What the browser calls (Next.js) | What the Next.js server calls (FastAPI, invisible to browser) |
|---|---|---|
| Product search in an invoice (as you type; the Sales invoices menu is enough) | `GET /api/products?search=…&status=active` | `GET /api/v1/products?…` |
| Customer search in an invoice | `GET /api/customers?search=…` | `GET /api/v1/customers?…` |
| Product search in stock-in (the Stock menu is enough) | `GET /api/stock?search=…` | `GET /api/v1/stock?…` |
| Invoice PDF | `GET /api/invoices/{id}/pdf` | `GET /api/v1/invoices/{id}/pdf` |
| Report Excel | `GET /api/reports/{report}?format=excel` | `GET /api/v1/reports/{report}?format=excel` |

- Client components make these GETs only via the feature's `api.ts` (e.g. `searchProducts(term)`), which uses `lib/client/api-client.ts`. `api-client` only accepts relative `/api/...` paths, so it cannot call any other host.
- In the proxy, GET is open only for paths in `lib/server/proxy-rules.ts`'s list; every other GET returns 405. If page data starts being fetched on the client by mistake, it fails immediately — and the Server Component rule (2.1) stays intact.
- Returnable items for returns are not on the client: invoice selection lives in the URL (`/returns/new?invoice_id=`), so the Server Component fetches them; the path is not in the proxy list (sprint 11).
- If a client GET is needed somewhere new: add the path to `proxy-rules.ts`, a function in the feature's `api.ts`, and a row in this table.

### 2.6 Security details

- `BACKEND_API_URL` is server-only env, **not `NEXT_PUBLIC_`**. So it never reaches the browser bundle.
- `lib/server/*` files start with `import "server-only"`. If mistakenly imported into a Client Component, the build fails.
- The proxy only accepts mutations coming from our own site: `Origin` header = own host, otherwise 403 (CSRF protection; the cookie is also `SameSite=Lax`).
- The proxy does not forward the browser's `Authorization` or `Cookie` headers to FastAPI; it sets the token itself from the cookie.
- If FastAPI is down, the proxy returns 502 `{"error": {"code": "backend_unavailable", …}}` — never the inner URL or stack.
- Since the browser never goes directly to FastAPI, in Production `CORS_ORIGINS` stays empty and FastAPI's port is not exposed
  (inside the Docker network only the `web` container reaches `http://api:8000`). So even if someone guesses the address, the browser cannot reach FastAPI.
- Backend error messages contain no internal URLs, and the proxy never returns FastAPI's `server` or other internal headers.

### 2.7 Verification: nothing is really visible in the browser

At the end of every sprint and before every Production deploy, **on a Production build** (`npm run build` + `npm start`, or Docker):

> In `npm run dev`, React 19 development helpers write Server Component internals (cookies, fetch responses) into the page's debug data.
> This only happens on the developer's own machine and does not exist in a Production build (the Playwright Production tests scan the HTML every time to confirm).


| Check | How | If correct |
|---|---|---|
| Network tab | DevTools → Network, go through the whole app (list, search, save, PDF, images) | Every request is to our own site: pages, `/api/...`, `/uploads/...`, `/_next/...`. No `:8000`, `api:8000`, or `/api/v1` anywhere |
| JavaScript bundle | After `npm run build`, `grep -r "8000\|/api/v1\|BACKEND_API_URL" .next/static` | Nothing found |
| Page HTML | View Source in the browser | No backend address or token, only data |
| Cookies | DevTools → Application → Cookies | `sb_session` present, `HttpOnly` ✓; `document.cookie` in the console shows no token |
| `localStorage` / `sessionStorage` | DevTools → Application | No token (only ordinary preferences like theme may exist) |
| Direct FastAPI (Production) | `curl http://<server>:8000/health` from outside | Not reachable |

These checks will also exist in the frontend test automation: Playwright will drive the whole app and inspect every network request URL; if even one goes outside our own site, the test fails.

---

## 3. Folder list

```
src/
├── app/
├── features/
├── components/
├── lib/
├── hooks/
├── types/
├── styles/
└── middleware.ts
```

| # | Folder | Job |
|---|---|---|
| 1 | `app/` | Routing only: pages, layouts, loading, errors, and Next.js API (`app/api`). Pages stay thin — they fetch from features and hand data to feature components |
| 2 | `features/` | Everything of each feature: components, server-side GETs, client mutation calls, types, small helpers |
| 3 | `components/` | Reusable common components: design-system UI, layout, and a few cross-feature composite components |
| 4 | `lib/` | Framework foundation: backend calls (server), proxy, session, client API caller, formatting, constants |
| 5 | `hooks/` | Common client hooks: running mutations, keeping filters in the URL, modals |
| 6 | `types/` | API types generated from the backend `openapi.json` plus common types |
| 7 | `styles/` | Tailwind v4 theme tokens (dark + light), fonts, animations (design system's `app.css`) |

---

## 4. Folder details

### 4.1 `app/`: routes

```
app/
├── layout.tsx                    # root: fonts, theme (from cookie, no flash), toast
├── globals.css                   # @import "../styles/theme.css"
├── not-found.tsx
├── global-error.tsx
│
├── (auth)/                       # without login ("(auth)" does not appear in the URL)
│   │                             # (no separate layout: each form provides its own AuthShell, because title and side text differ per form)
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── forgot-password/page.tsx  # email → 4-digit OTP → new password
│
├── (app)/                        # requires login
│   ├── layout.tsx                # AppShell; /auth/me on the server → sidebar menus
│   ├── error.tsx                 # error boundary for this section (ErrorState)
│   ├── forbidden/page.tsx        # no menu permission (403)
│   ├── dashboard/   page.tsx · loading.tsx
│   ├── invoices/    (list)/page.tsx · (list)/loading.tsx · new/page.tsx · [id]/page.tsx · [id]/edit/page.tsx
│   ├── products/    (list)/page.tsx · (list)/loading.tsx · [id]/page.tsx
│   ├── stock/       (list)/page.tsx · (list)/loading.tsx · layers/page.tsx · layers/loading.tsx
│   ├── customers/   (list)/page.tsx · (list)/loading.tsx · [id]/page.tsx
│   ├── payments/    page.tsx · loading.tsx
│   ├── returns/     (list)/page.tsx · (list)/loading.tsx · (list)/wastage/page.tsx · new/page.tsx · [id]/page.tsx
│   ├── expenses/    (list)/page.tsx · (list)/loading.tsx · categories/page.tsx
│   ├── reports/     [report]/page.tsx      # sales | profit-loss | due | stock | expenses (no loading.tsx: real 404)
│   └── settings/
│       ├── profile/page.tsx            # own name & password
│       ├── business/page.tsx           # Admin
│       ├── categories/page.tsx
│       ├── attributes/page.tsx         # Units · Colors · Sizes · Weights tabs
│       ├── payment-methods/page.tsx    # Admin (sidebar Admin-only: not a backend menu)
│       ├── users/(list)/page.tsx       # Admin (loading.tsx only here, not for [id])
│       ├── menu-permissions/page.tsx   # Admin: pick a user → their menus
│       └── users/[id]/menus/page.tsx   # Admin: menu permissions
│
└── api/                          # Next.js API (BFF): the browser only sees these
    ├── health/route.ts           # Next.js + backend /health (Docker healthcheck)
    ├── auth/
    │   ├── login/route.ts        # sets HttpOnly cookie from token
    │   ├── register/route.ts     # also sets the cookie
    │   ├── logout/route.ts       # blacklist + cookie removal
    │   ├── forgot-password/route.ts
    │   ├── verify-otp/route.ts
    │   └── reset-password/route.ts
    └── [...path]/route.ts        # everything else: POST/PUT/PATCH/DELETE → FastAPI; GET only for allow-listed paths

app/uploads/[...path]/route.ts    # images: fetched from backend and served (browser never sees backend)
app/design-system/                # development only: all tokens & components (404 in Production)
```

**The `loading.tsx` rule (learned in sprint 4):**
- `loading.tsx` only on pages like lists and the dashboard, not at the root of `(app)`.
- `[id]` detail pages must not sit under any `loading.tsx`. Reason: `loading.tsx` means Suspense, and Next.js starts streaming early;
  then if the record is not found (`notFound()`), the HTTP status stays 200 and React console shows error #419.
- If a detail page sits under a list, put the list in a route group: `users/(list)/page.tsx` + `users/(list)/loading.tsx`, alongside `users/[id]/menus/page.tsx`.
  The URL does not change (`(list)` does not appear in the URL).

**URL:** what the design system calls `/app/dashboard` is `/dashboard` here (route group `(app)` does not appear in the URL). Path storage in `components/layout/nav.ts` must be adjusted accordingly.

**What a page looks like:**

```tsx
// app/(app)/products/page.tsx  — Server Component, thin
import { requireMenu } from "@/lib/server/auth";
import { getProducts } from "@/features/products/server/queries";
import { getCategories } from "@/features/categories/server/queries";
import { ProductsView } from "@/features/products";
import { parseListParams } from "@/lib/search-params";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireMenu("Products");
  const params = parseListParams(await searchParams);
  const [products, categories] = await Promise.all([getProducts(params), getCategories()]);
  return <ProductsView products={products} categories={categories} params={params} />;
}
```

### 4.2 `features/`: by feature

Feature = module from the feature planning. Every feature has the same internal structure:

```
features/products/
├── components/              # UI of only this feature (not reusable)
│   ├── ProductsView.tsx     # "use client" — main page component, receives data via props
│   ├── ProductTable.tsx
│   ├── ProductFilters.tsx
│   ├── ProductFormDialog.tsx
│   └── ProductImageField.tsx
├── server/
│   └── queries.ts           # import "server-only"; getProducts(), getProduct(id) → backendFetch
├── api.ts                   # client mutations: createProduct(), updateProduct(), setStatus(), reorder(), uploadImage() → /api/...
├── types.ts                 # easy names from types/api.ts: Product, ProductInput …
├── constants.ts             # (if needed) status labels, column lists
├── utils.ts                 # (if needed) helpers only for this feature
└── index.ts                 # public door: what a page or another feature may import
```

| File | Used by | Rule |
|---|---|---|
| `server/queries.ts` | only `app/**/page.tsx` and layouts | `server-only`; all GETs live here, backend paths are written only here |
| `api.ts` | the feature's client components | calls only `/api/...`, via `lib/client/api-client.ts` |
| `components/*` | this feature | data comes via props; for search needed right away, GET via the feature's `api.ts` to Next.js `/api/...` (2.5), never to FastAPI |
| `index.ts` | pages and other features | direct imports of inner files are forbidden (enforced by ESLint) |

**Feature list**

| Feature folder | Feature-planning module | Pages | Main components |
|---|---|---|---|
| `auth` | 1. Authentication | login, register, forgot-password | LoginForm, RegisterForm, ForgotPasswordFlow (email → OTP → new password) |
| `users` | 2. Users & roles | settings/users, settings/profile | UsersView, UserFormDialog, UserStatusToggle, ProfileForm, ChangePasswordForm |
| `menu-permissions` | 3. Menu permissions | settings/menu-permissions, settings/users/[id]/menus | MenuPermissionEditor (tree checkboxes, starts from role defaults) |
| `business-settings` | 4. Business settings | settings/business | BusinessSettingsForm, LogoUploader |
| `attributes` | 5. Attributes | settings/attributes | AttributesView (four tabs), AttributeList |
| `categories` | 6. Categories | settings/categories | CategoriesView, SortableCategoryList, CategoryFormDialog |
| `products` | 7. Products | products, products/[id] | ProductsView, ProductTable, ProductFormDialog, ProductDetail |
| `stock` | 8. Stock (FIFO) | stock, stock/layers | StockView, LowStockList, StockLayerTable, StockInDialog |
| `customers` | 9. Customers | customers, customers/[id] | CustomersView, CustomerFormDialog, CustomerLedger (invoices & payments) |
| `invoices` | 10. Sales invoices | invoices, new, [id], [id]/edit | InvoicesView, InvoiceEditor (POS: product search, lines, live preview), InvoiceDetail, CompleteInvoiceButton |
| `payments` | 11. Payments & payment methods | payments, settings/payment-methods | PaymentsView, PaymentDialog, PaymentMethodsView |
| `returns` | 12. Returns & wastage | returns, new, [id], wastage | ReturnsView, ReturnInvoicePicker (step 1), ReturnWizard (items → Restock / Wastage → summary: `/returns/preview` amounts, Refund method), ReturnDetailView, WastageView |
| `expenses` | 13. Expenses | expenses, expenses/categories | ExpensesView (total expense = backend `total_amount`), ExpenseFormDialog, ExpenseCategoriesView (Drag & Drop, inline add / rename, Active / Inactive) |
| `dashboard` | 14. Dashboard | dashboard | KpiGrid, GettingStarted (first day), LowStockWidget, RecentInvoicesWidget, DueCustomersWidget (Collect → payment in customer ledger), RecentExpensesWidget — widgets are async Server Components, each in its own `<Suspense>` on the page |
| `reports` | 15. Reports | reports/[report] | ReportView (one table for all reports: columns + rows + totals; column type in `config.ts` key list), Excel = shared DownloadButton, print hides sidebar / header / filters and uses light theme |

**Feature to feature:** product search in an invoice or customer selection stays inside its own feature (`invoices/components/ProductSearch.tsx`) because it was built for the POS.
If something from another feature is needed, it can only be taken from that feature's `index.ts`. If a component is needed in three or more features, it moves to `components/shared/`.

### 4.3 `components/`: reusable common components

```
components/
├── ui/                     # verbatim from the design system (knows nothing about features)
│   ├── styles.ts           # classes for buttons, inputs, labels (creating new styles is forbidden)
│   ├── Button.tsx          # SubmitButton
│   ├── Form.tsx            # FormField, PasswordInput, CheckboxField, ChoiceGroup, OtpCodeInput
│   ├── Feedback.tsx        # StatusPill, Avatar, Skeleton, EmptyState, ErrorState, FormError, Toast, Reveal
│   ├── Overlay.tsx         # FormDialog, ConfirmDialog, ActionsMenu
│   ├── Data.tsx            # Card, KpiCard, Tabs, SegmentedControl, DataTable, Pagination, MeterBar, MiniBarChart, SaveBar
│   └── index.ts
├── layout/
│   ├── AppShell.tsx        # sidebar + header; receives menus via props (from server)
│   ├── Sidebar.tsx
│   ├── Header.tsx          # user menu, logout, theme toggle
│   ├── AuthShell.tsx
│   ├── BrandLogo.tsx
│   ├── ThemeToggle.tsx
│   ├── PageHeader.tsx      # title + description + action buttons on the right
│   └── nav.ts              # menu name → path & icon (names match the backend menus table exactly)
└── shared/                 # needed by several features, but knows no business rules
    ├── SearchInput.tsx     # after typing stops, changes URL ?search=
    ├── FilterSelect.tsx    # one URL filter (status, category …)
    ├── DateRangeFilter.tsx # ?from=&to=
    ├── PeriodSelect.tsx    # today / week / month; last_7_days … in reports
    ├── UrlPagination.tsx   # from meta, ?page= in the URL
    ├── Money.tsx           # "1250.00" → ৳ 1,250.00, right-aligned, tabular-nums
    ├── Quantity.tsx        # "3.500" → 3.5 + unit
    ├── ImageUpload.tsx     # preview, 2 MB & type validation, upload function via props
    ├── DownloadButton.tsx  # PDF / Excel from /api/...
    ├── DeleteButton.tsx    # ConfirmDialog + mutation + 409 message
    ├── SortableList.tsx    # Drag & Drop: mouse, touch & keyboard; on save failure restores previous order (no library)
    ├── ListLayout.tsx      # list page frame: toolbar + table / empty state + pagination
    ├── SearchPicker.tsx    # type-to-search picker (combobox, keyboard ↑↓ Enter Esc); stock-in, invoice
    └── Forbidden.tsx       # 403 screen
```

| Type | Where | How to recognize |
|---|---|---|
| Design-system primitives | `components/ui` | knows no data or API |
| Page structure | `components/layout` | present on every page |
| Composite reusable | `components/shared` | used by 2+ features, but knows no words like "invoice" or "product" |
| Feature-specific | `features/<x>/components` | knows business rules or specific APIs |

### 4.4 `lib/`: foundation

```
lib/
├── server/                     # import "server-only" — importing into client fails the build
│   ├── env.ts                  # getEnv(): BACKEND_API_URL, cookie names, Secure; read at runtime (not build time)
│   ├── session.ts              # getToken(), setSession(token, maxAge), clearSession()
│   ├── backend.ts              # backendFetch(): all GETs of Server Components; 401 → /login?session=expired, 403 → /forbidden, 404 → notFound()
│   │                           # backendFetchIfAllowed(): helper data (dropdowns) returns null on another menu's 403, page still opens
│   │                           # backendFetchOptional(): optional record (?edit=12): null on 403 / 404 (safe under loading.tsx too)
│   ├── auth.ts                 # getMe() (React cache: once per request), requireMenu(name), requireAdmin()
│   ├── proxy.ts                # forwardToBackend(request, path): headers, body (JSON / multipart), file stream, 502
│   ├── proxy-rules.ts          # which methods are allowed, which GET paths are open (2.5)
│   ├── origin.ts               # whether the request comes from our own site (Origin = host), common error JSON
│   └── auth-routes.ts          # work of login / register / logout / OTP routes (setting / clearing cookies)
├── client/
│   └── api-client.ts           # api.post('/products', body) → /api/products; throws ApiError
├── errors.ts                   # ApiError {status, code, message, details}; fieldErrors(details), errorMessage()
├── session-cookie.ts           # cookie names (sb_session, sb_reset), safeNextPath(); used by both middleware and server
├── format.ts                   # formatMoney, formatQuantity, formatDate, statusLabel (from design system)
├── search-params.ts            # parseListParams(): page, per_page, search, filter; toQuery()
├── constants.ts                # MENU names, ROLE, PER_PAGE, routes
└── utils.ts                    # cn() (clsx + tailwind-merge)
```

**Server backend call (in short):**

```ts
// lib/server/backend.ts
import "server-only";
import { redirect } from "next/navigation";
import { env } from "./env";
import { getToken } from "./session";

export async function backendFetch<T>(path: string, query?: Record<string, unknown>): Promise<T> {
  const url = new URL(`${env.BACKEND_API_URL}/api/v1${path}`);
  for (const [k, v] of Object.entries(query ?? {})) if (v != null && v !== "") url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${await getToken()}` }, cache: "no-store" });
  if (res.status === 401) redirect("/login?session=expired");
  if (res.status === 403) redirect("/forbidden");
  if (!res.ok) throw new Error(`Backend ${res.status} on ${path}`); // error.tsx will show, URL will not
  return res.json() as Promise<T>;
}
```

**Proxy route (in short):**

```ts
// app/api/[...path]/route.ts
import { forwardToBackend } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ path: string[] }> };
const handle = async (req: Request, { params }: Ctx) => forwardToBackend(req, (await params).path);

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
```

`forwardToBackend` first checks `proxy-rules.ts` (method, GET allow-list, Origin), then sets the cookie token and sends to FastAPI, returning status, body, and needed headers (`Content-Type`, `Content-Disposition`) verbatim.

### 4.5 `hooks/`: common client hooks

```
hooks/
├── useMutation.ts      # run, pending, success toast + router.refresh(), 422 → field errors, 409 → toast; returns run() → { ok, data } (undefined means failure, since 204 also returns undefined)
├── useUrlState.ts      # read & change URL search params (filters, page, tabs); navigation queue: not two at once, the last intent wins
├── useDebounce.ts      # wait for typing to stop in search
├── useDismiss.ts       # outside click / Esc (from design system)
└── useModalA11y.ts     # trap focus inside modals (from design system)
```

**What a mutation looks like on the client:**

```tsx
"use client";
const { run, pending, fieldErrors } = useMutation(createProduct, { success: "Product added" });
<form onSubmit={(e) => { e.preventDefault(); run(values).then((r) => r.ok && onClose()); }}>
  <FormField label="Name" error={fieldErrors.name} … />
  <SubmitButton pending={pending}>Save product</SubmitButton>
</form>
```

### 4.6 `types/`: API types

```
types/
├── api.ts       # generated file (hand-editing forbidden): npm run gen:api
└── common.ts    # Page<T>, PageMeta, ListParams, ApiErrorBody
```

`npm run gen:api` = `openapi-typescript ../Project_Backend/docs/openapi.json -o src/types/api.ts`.
When the backend API changes, running this command makes every stale type fail at build time. A feature's `types.ts` gives easy names from here:
`export type Product = components["schemas"]["ProductResponse"]`.

**Money and quantities stay strings** (`"1250.00"`). For display, only format via `Money` / `Quantity`; arithmetic and saving calculations on the frontend is forbidden — invoice totals come from `POST /invoices/preview`.

### 4.7 `styles/` & theme

```
styles/
└── theme.css    # design system's app.css: @theme tokens (sb-bg, sb-card, sb-brand …), dark + light, fonts, animations
```

- Tailwind v4: `@import "tailwindcss"` and `@theme`, so no `tailwind.config` file is needed; `@tailwindcss/postcss` in PostCSS.
- Colors always via tokens (`bg-sb-card`, `text-sb-muted`); direct hex is forbidden. Border radius 0px.
- The design system uppercases every `label` in DM Mono (for field labels). Text inside radio / option cards needs `choiceTextClass`, otherwise it also becomes uppercase.
- Toast appears at the bottom on desktop, at the top on mobile (dialogs slide up from the bottom on mobile; a bottom toast would cover their buttons).
- Forms use `noValidate`: validation is our own, with messages under the fields. If the browser's own tooltips (`min`, `max`, `type=email`) block submit, our messages cannot be shown.
- From a Server Component to a Client Component, **function props cannot be passed** (they are not serializable). If another feature's button is needed: pass a ReactNode (`actions`), or have the client component take the button from the other feature's `index.ts` itself using data.
- The frontend does not add or subtract money, not even for display: if needed, show the backend's two numbers side by side (e.g. "Due ৫,৮৭৭.৫০ · this payment ৫,০০০").
- PDF in a new tab: not a blob, but directly our own `/api/...` (the proxy's `Content-Disposition` provides the real file name).
- Fonts via `next/font/google` (Manrope, DM Sans, DM Mono), self-hosted, with no external requests.
- Theme lives in the `sb-theme` cookie (`lib/theme.ts`); the root layout reads it on the server and sets `<html data-theme>`, `ThemeProvider` changes it. So there is no wrong-theme flash on first load.

### 4.8 `middleware.ts`

| State | Action |
|---|---|
| On an `(app)` page without a cookie | Redirect to `/login?next=<path>` |
| On `/login`, `/register` with a cookie | Redirect to `/dashboard` |
| `/login?session=expired` | Delete cookie and show login page ("Session expired, please log in again") |
| `/api/*`, `/uploads/*`, static files | Do nothing |

Middleware only checks whether a cookie exists. Whether the token is real is FastAPI's job.

---

## 5. Import rules

```
app  ──▶  features (index.ts, server/queries.ts)  ──▶  components · hooks · lib · types
                           │
                           └──▶ another feature's index.ts (not inner files)
components ──▶ lib · hooks · types        (never features)
lib/server ──▶ only from server code       (not from client components)
```

Enforced via ESLint's `no-restricted-imports`:
- `@/features/*/components/*`, `@/features/*/api` are forbidden from outside the feature.
- `@/features/**` is forbidden from `@/components/**`.
- `@/lib/server/**` or `*/server/*` is forbidden in `"use client"` files (`server-only` also blocks it).

Imports always use the `@/` alias (`@/components/ui`), never `../../..`.

---

## 6. Naming

| Thing | Rule | Example |
|---|---|---|
| Folders, routes | kebab-case | `business-settings`, `payment-methods` |
| Component files | PascalCase | `ProductFormDialog.tsx` |
| Main page component | `<Feature>View` | `ProductsView`, `InvoiceEditor` |
| Server GETs | `get…` | `getProducts`, `getInvoice` |
| Client mutations | verb-first | `createProduct`, `completeInvoice`, `deletePayment` |
| Hooks | `use…` | `useMutation`, `useUrlState` |
| Types | PascalCase, `Input` = body being sent | `Product`, `ProductInput` |
| Client components | `"use client"` on the first line; anything non-interactive stays a Server Component | |

---

## 7. Summary: where each task goes

| Task | Place |
|---|---|
| New page / URL | `app/(app)/<route>/page.tsx` (thin) |
| Fetching page data (GET) | `features/<x>/server/queries.ts` → `lib/server/backend.ts` |
| Forms, tables, dialogs (one feature) | `features/<x>/components/` |
| Save / edit / delete | `features/<x>/api.ts` → `/api/...` → `app/api/[...path]/route.ts` → FastAPI |
| Login, logout, register, password reset | `app/api/auth/*/route.ts` (setting / clearing cookies) |
| Buttons, inputs, modals, tables | `components/ui/` (design system) |
| Sidebar, header | `components/layout/` |
| Common parts for several features (search, dates, money, upload) | `components/shared/` |
| Menu permission check | `lib/server/auth.ts` (`requireMenu`) + `(app)/layout.tsx` |
| API types | `types/api.ts` (generated) |
| Colors, fonts, theme | `styles/theme.css` |

---

## 8. Final file & folder hierarchy

```
Project_FrontEnd/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── global-error.tsx
│   │   ├── (auth)/
│   │   │   ├── layout.tsx
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── forgot-password/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx
│   │   │   ├── error.tsx
│   │   │   ├── forbidden/page.tsx
│   │   │   ├── dashboard/{page,loading}.tsx
│   │   │   ├── invoices/(list)/{page,loading}.tsx · new/page.tsx · [id]/page.tsx · [id]/edit/page.tsx
│   │   │   ├── products/(list)/{page,loading}.tsx · [id]/page.tsx
│   │   │   ├── stock/(list)/{page,loading}.tsx · layers/{page,loading}.tsx
│   │   │   ├── customers/(list)/{page,loading}.tsx · [id]/page.tsx
│   │   │   ├── payments/{page,loading}.tsx      # edit ?edit=<id> (server refetches)
│   │   │   ├── returns/(list)/{page,loading}.tsx · (list)/wastage/page.tsx · new/page.tsx · [id]/page.tsx   # new: without ?invoice_id step 1, with steps 2–3
│   │   │   ├── expenses/(list)/{page,loading}.tsx · categories/page.tsx   # edit ?edit=<id>; total expense from backend
│   │   │   ├── reports/[report]/page.tsx   # no loading.tsx: unknown report gets a real 404 (dynamicParams=false doesn't work in Production)
│   │   │   └── settings/
│   │   │       ├── profile/page.tsx
│   │   │       ├── business/page.tsx
│   │   │       ├── categories/page.tsx
│   │   │       ├── attributes/page.tsx
│   │   │       ├── payment-methods/page.tsx
│   │   │       ├── users/(list)/{page,loading}.tsx
│   │   │       ├── menu-permissions/page.tsx
│   │   │       └── users/[id]/menus/page.tsx
│   │   ├── design-system/{page,DesignSystemView,mock}.tsx   # local only
│   │   ├── uploads/[...path]/route.ts
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── auth/{login,register,logout,forgot-password,verify-otp,reset-password}/route.ts
│   │       └── [...path]/route.ts
│   │
│   ├── features/
│   │   ├── auth/              components/ · api.ts · types.ts · index.ts
│   │   ├── users/             components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── menu-permissions/  components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── business-settings/ components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── attributes/        components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── categories/        components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── products/          components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── stock/             components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── customers/         components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── invoices/          components/ · server/queries.ts · api.ts · types.ts · utils.ts · index.ts
│   │   ├── payments/          components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── returns/           components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── expenses/          components/ · server/queries.ts · api.ts · types.ts · index.ts
│   │   ├── dashboard/         components/ · server/queries.ts · types.ts · index.ts
│   │   └── reports/           components/ · server/queries.ts · config.ts · types.ts · index.ts
│   │
│   ├── components/
│   │   ├── ui/        styles.ts · Button.tsx · Form.tsx · Feedback.tsx · Overlay.tsx · Data.tsx · index.ts
│   │   ├── layout/    AppShell · Sidebar · Header · AuthShell · BrandLogo · ThemeToggle · ThemeProvider · PageHeader · nav.ts
│   │   └── shared/    SearchInput · FilterSelect · DateRangeFilter · PeriodSelect · UrlPagination · ListLayout · SearchPicker · Money · Quantity
│   │                  ImageUpload · DownloadButton · DeleteButton · SortableList · Forbidden
│   │
│   ├── lib/
│   │   ├── server/    env.ts · session.ts · backend.ts · auth.ts · proxy.ts · proxy-rules.ts · origin.ts · auth-routes.ts
│   │   ├── client/    api-client.ts
│   │   └── errors.ts · format.ts · search-params.ts · constants.ts · theme.ts · session-cookie.ts · utils.ts
│   │
│   ├── hooks/         useMutation.ts · useUrlState.ts · useDebounce.ts · useDismiss.ts · useModalA11y.ts
│   ├── types/         api.ts (generated) · common.ts
│   ├── styles/        theme.css
│   ├── instrumentation.ts   # env validation at server startup
│   └── middleware.ts
│
├── tests/
│   ├── e2e/           # Playwright: flows per feature + guards (network, console errors, side-scroll on mobile)
│   └── unit/          # Vitest: lib/ (search-params, errors, format, proxy-rules)
├── public/            favicon, logo
├── docker/
│   └── Dockerfile     # multi-stage: deps → build → runner (output: "standalone", non-root)
├── docker-compose.yml # web service; joined to backend network, BACKEND_API_URL=http://api:8000
├── .dockerignore
├── .env.example       # BACKEND_API_URL, SESSION_COOKIE_SECURE
├── next.config.ts     # output: "standalone", poweredByHeader: false, security headers
├── playwright.config.ts
├── vitest.config.ts   # @ alias, empty stand-in for server-only
├── postcss.config.mjs # @tailwindcss/postcss
├── eslint.config.mjs  # next + no-restricted-imports (section 5)
├── tsconfig.json      # strict, "@/*" → "src/*"
├── package.json
├── frontend-project-structure.md
└── frontend-sprint-planning.md
```

---

## 9. Packages

| Package | Why |
|---|---|
| `next`, `react`, `react-dom` | framework |
| `tailwindcss`, `@tailwindcss/postcss` | styling (v4) |
| `clsx`, `tailwind-merge` | `cn()` (like the design system) |
| `lucide-react` | icons (like the design system) |
| `sonner` | toasts (like the design system) |
| `server-only` | prevent server code reaching the client |
| `openapi-typescript` (dev) | types from `openapi.json` |
| `typescript`, `eslint`, `eslint-config-next` (dev) | types & code rules |
| `@playwright/test`, `@axe-core/playwright` (dev) | E2E tests, network guard, accessibility |
| `vitest` (dev) | unit tests for `lib/` (search-params, errors, format, proxy-rules) |

Form & data libraries (React Query, Redux, react-hook-form, zod) are **not needed**.
Data comes from Server Components, refreshes via `router.refresh()`, and input validation shows on the form via the backend's 422 `details`.

---

## 10. Environment Variables

| Name | Example | Where |
|---|---|---|
| `BACKEND_API_URL` | local `http://localhost:8000`, in Docker `http://api:8000` | server only (not `NEXT_PUBLIC_`) |
| `SESSION_COOKIE_SECURE` | `false` locally, `true` in Production (HTTPS) | server only |
| `WEB_HOST_PORT` | `3002` | external port in Docker (3000 and 3001 are busy with other projects on this Mac); `npm run dev` also runs on 3002 |

No variable will start with `NEXT_PUBLIC_`. There is no secret or internal address the browser needs to know.
