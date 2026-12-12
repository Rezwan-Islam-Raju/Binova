# Database Index Planning

> Basis: [database-planning.md](database-planning.md) and [project-feature-planning.md](project-feature-planning.md). Database: PostgreSQL.

## General Rules

1. **Primary Keys:** PostgreSQL creates an index on each table's `id` automatically. They are therefore not listed below.
2. **Ordinary UNIQUE constraints:** e.g. `UNIQUE (tenant_id, code)`. These also create an index on their own. Below they are marked as type "auto"; no separate `CREATE INDEX` is needed for them.
3. **Expression / Partial UNIQUE:** e.g. `LOWER(name)` or `WHERE is_walk_in`. These cannot be done with constraints; they must be created with `CREATE UNIQUE INDEX`.
4. **`tenant_id` first:** in a multi-tenant app almost every query has `WHERE tenant_id = ?`. So in composite indexes `tenant_id` is the first column.
5. **Foreign keys:** PostgreSQL does **not** create indexes on FK columns automatically. Indexes were kept only on FKs that are used in JOINs or checked by `ON DELETE RESTRICT/CASCADE` (e.g. whether a category has products before deletion).
6. **No extra indexes:** every index slows INSERT/UPDATE. So indexes were kept only for the queries the features will actually run.

**Naming:** `uq_<table>_<cols>` = unique, `ix_<table>_<cols>` = ordinary index.

---

## Indexes per Table

### 1. `tenants`

No extra indexes needed. Every lookup happens via `id` (PK).

### 2. `users`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_users_email` | `LOWER(email)` | Unique, Expression | Finding a user by email on login & forgot-password; guarantees case-insensitive unique emails |
| `ix_users_tenant` | `(tenant_id)` | B-tree | User list: an Admin sees their own tenant's users |

### 3. `password_reset_otps`

No extra indexes needed. The table stays small (only recent OTPs).

### 4. `token_blacklist`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `jti` UNIQUE | `(jti)` | Unique (auto) | The token blacklist is checked on **every API request**, so this is the most-used lookup |

### 5. `menus`

No extra indexes needed. There are only a handful of menus in the whole system.

### 6. `user_menus`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_user_menus_user_menu` | `(user_id, menu_id)` | Unique (auto) | Loading a user's menus after login; prevents granting the same menu twice |

### 7. `role_default_menus`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_role_default_menus_role_menu` | `(role, menu_id)` | Unique (auto) | Finding a role's default menus when creating a new user |

### 8. `business_settings`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `tenant_id` UNIQUE | `(tenant_id)` | Unique (auto) | Loading a tenant's settings (needed by invoices, VAT, low stock, everywhere) |

### 9–12. `colors`, `units`, `sizes`, `weights`

> The same indexes on all four tables.

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_<table>_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | Case-insensitive unique names ("Red" = "red"); also serves the tenant's list |

### 13. `categories`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_categories_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | Case-insensitive unique names |
| `ix_categories_tenant_position` | `(tenant_id, position)` | B-tree | Category list in drag & drop order |

### 14. `products`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_products_tenant_code` | `(tenant_id, code)` | Unique (auto) | Unique product codes; finding a product by code |
| `ix_products_tenant_position` | `(tenant_id, position)` | B-tree | Product list in drag & drop order |
| `ix_products_category_position` | `(category_id, position)` | B-tree (FK) | Products shown per category; checking whether a category has products before deletion |

### 15. `stock_layers`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `ix_stock_layers_fifo` | `(product_id, stock_date, id)` `INCLUDE (remaining_quantity)` `WHERE remaining_quantity > 0` | Partial, Covering | **The core FIFO index.** Finds a product's oldest layer that still has stock at sale time. Also serves current stock, the stock list and low-stock math. Exhausted layers stay out of the index, keeping it small. |
| `ix_stock_layers_tenant_date` | `(tenant_id, stock_date DESC)` | B-tree | Date filter for the stock history (Stock In) list and the stock report |

### 16. `customers`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_customers_tenant_phone` | `(tenant_id, phone)` | Unique (auto) | Finding a customer by phone number; also serves the tenant's customer list |
| `uq_customers_walk_in` | `(tenant_id)` `WHERE is_walk_in = true` | Unique, Partial | Guarantees exactly one Walk-in Customer per tenant and finds it fast |
| `ix_customers_due` | `(tenant_id, total_due DESC)` `WHERE total_due > 0` | Partial | Customer due list, dashboard due customers (top 10), due report |

### 17. `sales_invoices`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_sales_invoices_tenant_no` | `(tenant_id, invoice_no)` | Unique (auto) | Finding an invoice by number |
| `ix_sales_invoices_tenant_date` | `(tenant_id, invoice_date DESC, id DESC)` | B-tree | Invoice list, dashboard recent invoices (top 10) |
| `ix_sales_invoices_tenant_status_date` | `(tenant_id, status, invoice_date)` | B-tree | Dashboard & reports: sales, VAT, profit of Completed invoices per period; counts of Draft/Completed invoices |
| `ix_sales_invoices_customer_date` | `(customer_id, invoice_date DESC)` | B-tree (FK) | A customer's invoice list; check before customer deletion |

### 18. `sales_invoice_items`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `ix_sales_invoice_items_invoice` | `(invoice_id)` | B-tree (FK) | Loading all lines of an invoice (detail, PDF, returns); CASCADE on invoice delete |
| `ix_sales_invoice_items_product` | `(product_id)` | B-tree (FK) | Checking sales history before product deletion; sales report per product |

### 19. `invoice_item_stock_allocations`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `ix_allocations_invoice_item` | `(invoice_item_id)` | B-tree (FK) | COGS math per invoice line; figuring out which layer stock returns to or how much wastage loss there is |

### 20. `payment_methods`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_payment_methods_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | Case-insensitive unique names; the tenant's method list |

### 21. `customer_payments`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `ix_customer_payments_invoice` | `(invoice_id)` | B-tree (FK) | Viewing all payments of an invoice; recomputing Paid/Due |
| `ix_customer_payments_customer_date` | `(customer_id, payment_date DESC)` | B-tree (FK) | Customer payment history |
| `ix_customer_payments_tenant_date` | `(tenant_id, payment_date)` | B-tree | Total collections per period on the dashboard & reports |

### 22. `sales_returns`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_sales_returns_tenant_no` | `(tenant_id, return_no)` | Unique (auto) | Finding a return by number |
| `ix_sales_returns_tenant_date` | `(tenant_id, return_date DESC)` | B-tree | Return list; returns per period on the dashboard & reports |

### 23. `sales_return_items`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `ix_sales_return_items_return` | `(return_id)` | B-tree (FK) | Loading all items of a return; CASCADE |
| `ix_sales_return_items_wastage` | `(tenant_id, created_at DESC)` `WHERE return_type = 'wastage'` | Partial | Wastage list; wastage loss per period on the dashboard & reports |

### 24. `expense_categories`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `uq_expense_categories_tenant_name` | `(tenant_id, LOWER(name))` | Unique, Expression | Unique category names |
| `ix_expense_categories_tenant_position` | `(tenant_id, position)` | B-tree | List in drag & drop order |

### 25. `expenses`

| Index | Columns | Type | Why needed |
|---|---|---|---|
| `ix_expenses_tenant_date` | `(tenant_id, expense_date DESC)` | B-tree | Expense list & date filter; dashboard recent expenses; expense report |

---

## Deliberately Left Without Indexes

| Columns | Reason |
|---|---|
| `created_by` on all tables | Stored for information only; no query or filter uses it, and users are deactivated rather than deleted |
| `customer_payments.payment_method_id`, `sales_returns.refund_method_id` | Payment methods are rarely deleted; add later if per-method reports are needed |
| `sales_returns.customer_id`, `sales_return_items.product_id` | Customer/product deletion is already blocked earlier by invoices; no separate query |
| `status` or `role` alone | Only 2–3 values, so a standalone index is useless; present as part of composite indexes where needed |
| Cleanup jobs (`expires_at`) and rarely used FK checks (OTP, tokens, menus, units/colors/sizes, stock layers, returns, expense categories) | Run very rarely or the tables are small; a sequential scan is enough. Can be added later if things get slow |

## May Be Needed Later

| Index | When it would be needed |
|---|---|
| `pg_trgm` GIN indexes on `products.name`, `customers.name` | If a feature is added that searches by product or customer name (`ILIKE '%...%'`) |
| Indexes on a product-variant table | If the decision is made to support multiple Colors/Sizes per product |
