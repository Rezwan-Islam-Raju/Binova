# Data Schema Definition (SQL)

> **Database:** PostgreSQL 14 or later.
>
> **Basis:**
> - [database-planning.md](database-planning.md): tables, columns, data types, constraints
> - [database-index-planning.md](database-index-planning.md): indexes
> - [Database_ERD](Database_ERD/index.html): FKs and cardinality
> - [Data_Flow_Diagram](Data_Flow_Diagram/index.html): which process writes to or reads from which table

## How to use

- Run the SQL blocks below **in this order, top to bottom**. Each table depends on tables created before it via FKs.
- The entire script runs inside a single `BEGIN … COMMIT` transaction. If anything fails, nothing gets created.

## Naming and rules

| Topic | Rule |
|---|---|
| Primary Key | `id BIGINT GENERATED ALWAYS AS IDENTITY` |
| Money | `NUMERIC(14,2)` |
| Quantity | `NUMERIC(12,3)` |
| Status / Type | `VARCHAR(20)` + `CHECK` |
| Constraint names | `pk_` primary key · `fk_` foreign key · `uq_` unique · `ck_` check |
| Index names | `ix_` regular index · `uq_` unique index (per the Index planning doc) |
| FK `ON DELETE` | Whatever the plan says: `CASCADE` or `RESTRICT`. If the plan says nothing, PostgreSQL's default `NO ACTION`, which blocks deletes like `RESTRICT` |
| `created_at` / `updated_at` | Only `DEFAULT now()` in the database. `updated_at` is set on UPDATE by SQLAlchemy (`onupdate=func.now()`); there is no trigger in the database |

**The database will not enforce these — the app must ensure them** (per the ERD's "App-level rules"):
- All relationships are within the same tenant. For example, a product's `category_id` must not point to another tenant's category.
- A payment's or return's `customer_id` must equal the corresponding invoice's `customer_id`.
- A completed invoice must have at least one line.
- A line's total returned quantity must not exceed the sold quantity. Within a single record the database itself blocks this (`returned_quantity <= quantity`).

---

## 0. Start: Transaction

```sql
BEGIN;
```

---

## Module 1–2: Tenant, User and Authentication

### 1. `tenants`

```sql
CREATE TABLE tenants (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    status      VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_tenants PRIMARY KEY (id),
    CONSTRAINT ck_tenants_status CHECK (status IN ('active', 'inactive'))
);
-- Index: nothing extra beyond the PK
```

### 2. `users`

```sql
CREATE TABLE users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id      BIGINT       NOT NULL,
    name           VARCHAR(100) NOT NULL,
    email          VARCHAR(150) NOT NULL,          -- Cannot be changed (app level)
    password_hash  VARCHAR(255) NOT NULL,          -- bcrypt / argon2
    role           VARCHAR(20)  NOT NULL DEFAULT 'admin',
    status         VARCHAR(20)  NOT NULL DEFAULT 'active',
    last_login_at  TIMESTAMPTZ  NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT fk_users_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    CONSTRAINT ck_users_role   CHECK (role IN ('admin', 'manager', 'salesman')),
    CONSTRAINT ck_users_status CHECK (status IN ('active', 'inactive'))
);

-- Case-insensitive unique email; used for login and forgot-password lookup
CREATE UNIQUE INDEX uq_users_email ON users (LOWER(email));
-- Admin's user list
CREATE INDEX ix_users_tenant ON users (tenant_id);
```

### 3. `password_reset_otps`

```sql
CREATE TABLE password_reset_otps (
    id           BIGINT GENERATED ALWAYS AS IDENTITY,
    user_id      BIGINT       NOT NULL,
    otp_hash     VARCHAR(255) NOT NULL,            -- Hash of the 4-digit OTP
    expires_at   TIMESTAMPTZ  NOT NULL,
    attempts     SMALLINT     NOT NULL DEFAULT 0,  -- Number of wrong attempts
    verified_at  TIMESTAMPTZ  NULL,
    used_at      TIMESTAMPTZ  NULL,                -- Cannot be used again after one use
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_password_reset_otps PRIMARY KEY (id),
    CONSTRAINT fk_password_reset_otps_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_password_reset_otps_attempts CHECK (attempts >= 0)
);
-- Index: nothing extra (the table will stay small)
```

### 4. `token_blacklist`

```sql
CREATE TABLE token_blacklist (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    jti         VARCHAR(64) NOT NULL,              -- JWT's jti claim
    user_id     BIGINT      NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,              -- Records can be deleted after this
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_token_blacklist PRIMARY KEY (id),
    -- Every API request checks this via this unique index
    CONSTRAINT uq_token_blacklist_jti UNIQUE (jti),
    CONSTRAINT fk_token_blacklist_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE
);
```

---

## Module 3: Menu Permission

### 5. `menus`

```sql
-- A single list for the whole system (no tenant_id)
CREATE TABLE menus (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    name        VARCHAR(100) NOT NULL,
    parent_id   BIGINT       NULL,                 -- NULL = top-level menu, otherwise sub-menu
    position    INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_menus PRIMARY KEY (id),
    CONSTRAINT fk_menus_parent FOREIGN KEY (parent_id) REFERENCES menus (id)
);
-- Index: nothing extra (a handful of menus)
```

### 6. `user_menus`

```sql
CREATE TABLE user_menus (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT      NOT NULL,
    user_id     BIGINT      NOT NULL,
    menu_id     BIGINT      NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_user_menus PRIMARY KEY (id),
    CONSTRAINT fk_user_menus_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    CONSTRAINT fk_user_menus_user   FOREIGN KEY (user_id)   REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_menus_menu   FOREIGN KEY (menu_id)   REFERENCES menus (id),
    -- The same menu is not assigned to the same user twice; loading the user's menus at login also uses this index
    CONSTRAINT uq_user_menus_user_menu UNIQUE (user_id, menu_id)
);
```

### 7. `role_default_menus`

```sql
-- A single list for the whole system (no tenant_id)
CREATE TABLE role_default_menus (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    role        VARCHAR(20) NOT NULL,
    menu_id     BIGINT      NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_role_default_menus PRIMARY KEY (id),
    CONSTRAINT fk_role_default_menus_menu FOREIGN KEY (menu_id) REFERENCES menus (id),
    CONSTRAINT ck_role_default_menus_role CHECK (role IN ('admin', 'manager', 'salesman')),
    CONSTRAINT uq_role_default_menus_role_menu UNIQUE (role, menu_id)
);
```

---

## Module 4: Business Settings

### 8. `business_settings`

```sql
CREATE TABLE business_settings (
    id               BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id        BIGINT        NOT NULL,
    logo_url         VARCHAR(500)  NULL,
    business_name    VARCHAR(150)  NOT NULL,
    email            VARCHAR(150)  NULL,
    phone            VARCHAR(20)   NULL,
    address          TEXT          NULL,
    vat_percentage   NUMERIC(5,2)  NOT NULL DEFAULT 0,
    lowest_quantity  NUMERIC(12,3) NOT NULL DEFAULT 0,
    currency_code    CHAR(3)       NOT NULL DEFAULT 'BDT',
    invoice_type     VARCHAR(20)   NOT NULL DEFAULT 'standard',
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_business_settings PRIMARY KEY (id),
    CONSTRAINT fk_business_settings_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    -- One settings row per tenant (1 : 0..1)
    CONSTRAINT uq_business_settings_tenant UNIQUE (tenant_id),
    CONSTRAINT ck_business_settings_vat CHECK (vat_percentage BETWEEN 0 AND 100),
    CONSTRAINT ck_business_settings_invoice_type CHECK (invoice_type IN ('standard', 'thermal'))
);
```

---

## Module 5: Product Attributes

### 9–12. `colors`, `units`, `sizes`, `weights`

```sql
CREATE TABLE colors (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT      NOT NULL,
    name        VARCHAR(50) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_colors PRIMARY KEY (id),
    CONSTRAINT fk_colors_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id)
);
CREATE UNIQUE INDEX uq_colors_tenant_name ON colors (tenant_id, LOWER(name));

CREATE TABLE units (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT      NOT NULL,
    name        VARCHAR(50) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_units PRIMARY KEY (id),
    CONSTRAINT fk_units_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id)
);
CREATE UNIQUE INDEX uq_units_tenant_name ON units (tenant_id, LOWER(name));

CREATE TABLE sizes (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT      NOT NULL,
    name        VARCHAR(50) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_sizes PRIMARY KEY (id),
    CONSTRAINT fk_sizes_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id)
);
CREATE UNIQUE INDEX uq_sizes_tenant_name ON sizes (tenant_id, LOWER(name));

-- Note: no table references weights via FK yet (open question in the feature planning)
CREATE TABLE weights (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT      NOT NULL,
    name        VARCHAR(50) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_weights PRIMARY KEY (id),
    CONSTRAINT fk_weights_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id)
);
CREATE UNIQUE INDEX uq_weights_tenant_name ON weights (tenant_id, LOWER(name));
```

---

## Module 6–7: Category and Product

### 13. `categories`

```sql
CREATE TABLE categories (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT       NOT NULL,
    name        VARCHAR(100) NOT NULL,
    image_url   VARCHAR(500) NULL,                 -- Optional
    position    INTEGER      NOT NULL DEFAULT 0,   -- Drag & Drop order
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT fk_categories_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id)
);
CREATE UNIQUE INDEX uq_categories_tenant_name ON categories (tenant_id, LOWER(name));
CREATE INDEX ix_categories_tenant_position ON categories (tenant_id, position);
```

### 14. `products`

```sql
CREATE TABLE products (
    id           BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id    BIGINT        NOT NULL,
    code         VARCHAR(30)   NOT NULL,           -- Auto-generated in the backend
    name         VARCHAR(150)  NOT NULL,
    category_id  BIGINT        NOT NULL,
    unit_id      BIGINT        NULL,
    color_id     BIGINT        NULL,
    size_id      BIGINT        NULL,
    sales_price  NUMERIC(14,2) NOT NULL,
    image_url    VARCHAR(500)  NULL,               -- Optional
    status       VARCHAR(20)   NOT NULL DEFAULT 'active',
    position     INTEGER       NOT NULL DEFAULT 0, -- Drag & Drop order
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_products PRIMARY KEY (id),
    CONSTRAINT fk_products_tenant   FOREIGN KEY (tenant_id)   REFERENCES tenants (id),
    -- If products exist, category / attribute deletion is blocked
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_products_unit     FOREIGN KEY (unit_id)     REFERENCES units (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_products_color    FOREIGN KEY (color_id)    REFERENCES colors (id)     ON DELETE RESTRICT,
    CONSTRAINT fk_products_size     FOREIGN KEY (size_id)     REFERENCES sizes (id)      ON DELETE RESTRICT,
    CONSTRAINT uq_products_tenant_code UNIQUE (tenant_id, code),
    CONSTRAINT ck_products_sales_price CHECK (sales_price >= 0),
    CONSTRAINT ck_products_status CHECK (status IN ('active', 'inactive'))
);
CREATE INDEX ix_products_tenant_position   ON products (tenant_id, position);
CREATE INDEX ix_products_category_position ON products (category_id, position);
```

---

## Module 8: Product Stock (FIFO)

### 15. `stock_layers`

```sql
CREATE TABLE stock_layers (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id           BIGINT        NOT NULL,
    product_id          BIGINT        NOT NULL,
    purchase_unit_cost  NUMERIC(14,2) NOT NULL,
    quantity            NUMERIC(12,3) NOT NULL,
    remaining_quantity  NUMERIC(12,3) NOT NULL,    -- Equals quantity at creation
    stock_date          DATE          NOT NULL,    -- FIFO order
    created_by          BIGINT        NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_stock_layers PRIMARY KEY (id),
    CONSTRAINT fk_stock_layers_tenant     FOREIGN KEY (tenant_id)  REFERENCES tenants (id),
    CONSTRAINT fk_stock_layers_product    FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_layers_created_by FOREIGN KEY (created_by) REFERENCES users (id),
    CONSTRAINT ck_stock_layers_cost      CHECK (purchase_unit_cost >= 0),
    CONSTRAINT ck_stock_layers_quantity  CHECK (quantity > 0),
    -- remaining will never go below 0 or above quantity
    CONSTRAINT ck_stock_layers_remaining CHECK (remaining_quantity >= 0 AND remaining_quantity <= quantity)
);

-- FIFO's main index: only layers that still have stock left
CREATE INDEX ix_stock_layers_fifo ON stock_layers (product_id, stock_date, id)
    INCLUDE (remaining_quantity)
    WHERE remaining_quantity > 0;
-- Date filter for stock history and stock reports
CREATE INDEX ix_stock_layers_tenant_date ON stock_layers (tenant_id, stock_date DESC);
```

---

## Module 9: Customer

### 16. `customers`

```sql
CREATE TABLE customers (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT        NOT NULL,
    name        VARCHAR(100)  NOT NULL,
    phone       VARCHAR(20)   NULL,
    is_walk_in  BOOLEAN       NOT NULL DEFAULT false,
    total_sale  NUMERIC(14,2) NOT NULL DEFAULT 0,  -- Updated by the system
    total_paid  NUMERIC(14,2) NOT NULL DEFAULT 0,  -- Updated by the system
    total_due   NUMERIC(14,2) NOT NULL DEFAULT 0,  -- Updated by the system
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_customers PRIMARY KEY (id),
    CONSTRAINT fk_customers_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    -- The same phone cannot appear twice in the same tenant (NULLs may occur multiple times)
    CONSTRAINT uq_customers_tenant_phone UNIQUE (tenant_id, phone)
);

-- One Walk-in Customer per tenant
CREATE UNIQUE INDEX uq_customers_walk_in ON customers (tenant_id) WHERE is_walk_in = true;
-- Customer due list, dashboard's due customers, due report
CREATE INDEX ix_customers_due ON customers (tenant_id, total_due DESC) WHERE total_due > 0;
```

---

## Module 10: Sales Invoice

### 17. `sales_invoices`

```sql
CREATE TABLE sales_invoices (
    id                       BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id                BIGINT        NOT NULL,
    invoice_no               VARCHAR(30)   NOT NULL,          -- Auto-generated
    customer_id              BIGINT        NOT NULL,
    invoice_date             DATE          NOT NULL,
    status                   VARCHAR(20)   NOT NULL DEFAULT 'draft',
    payment_status           VARCHAR(20)   NOT NULL DEFAULT 'unpaid',
    sub_total                NUMERIC(14,2) NOT NULL DEFAULT 0, -- Sum of all line_totals
    invoice_discount_amount  NUMERIC(14,2) NOT NULL DEFAULT 0,
    taxable_amount           NUMERIC(14,2) NOT NULL DEFAULT 0, -- sub_total − invoice_discount_amount
    vat_rate                 NUMERIC(5,2)  NOT NULL DEFAULT 0, -- VAT % at creation time
    vat_amount               NUMERIC(14,2) NOT NULL DEFAULT 0, -- taxable_amount × vat_rate ÷ 100
    grand_total              NUMERIC(14,2) NOT NULL DEFAULT 0, -- taxable_amount + vat_amount
    paid_amount              NUMERIC(14,2) NOT NULL DEFAULT 0,
    return_amount            NUMERIC(14,2) NOT NULL DEFAULT 0,
    refund_amount            NUMERIC(14,2) NOT NULL DEFAULT 0,
    due_amount               NUMERIC(14,2) NOT NULL DEFAULT 0, -- grand_total − return_amount − (paid_amount − refund_amount)
    note                     TEXT          NULL,
    completed_at             TIMESTAMPTZ   NULL,
    created_by               BIGINT        NULL,
    created_at               TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at               TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_sales_invoices PRIMARY KEY (id),
    CONSTRAINT fk_sales_invoices_tenant     FOREIGN KEY (tenant_id)   REFERENCES tenants (id),
    CONSTRAINT fk_sales_invoices_customer   FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_sales_invoices_created_by FOREIGN KEY (created_by)  REFERENCES users (id),
    CONSTRAINT uq_sales_invoices_tenant_no UNIQUE (tenant_id, invoice_no),
    CONSTRAINT ck_sales_invoices_status CHECK (status IN ('draft', 'completed', 'returned')),
    CONSTRAINT ck_sales_invoices_payment_status CHECK (payment_status IN ('unpaid', 'partial', 'paid', 'settled'))
);

-- Invoice list, dashboard's recent invoices
CREATE INDEX ix_sales_invoices_tenant_date ON sales_invoices (tenant_id, invoice_date DESC, id DESC);
-- Dashboard & reports: Completed invoices by period, counts of Draft/Completed
CREATE INDEX ix_sales_invoices_tenant_status_date ON sales_invoices (tenant_id, status, invoice_date);
-- Customer's invoice list; check before deleting a customer
CREATE INDEX ix_sales_invoices_customer_date ON sales_invoices (customer_id, invoice_date DESC);
```

### 18. `sales_invoice_items`

```sql
CREATE TABLE sales_invoice_items (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id             BIGINT        NOT NULL,
    invoice_id            BIGINT        NOT NULL,
    product_id            BIGINT        NOT NULL,
    quantity              NUMERIC(12,3) NOT NULL,
    unit_price            NUMERIC(14,2) NOT NULL,           -- Sale price at time of sale
    line_gross            NUMERIC(14,2) NOT NULL,           -- quantity × unit_price
    line_discount_amount  NUMERIC(14,2) NOT NULL DEFAULT 0,
    line_total            NUMERIC(14,2) NOT NULL,           -- line_gross − line_discount_amount
    returned_quantity     NUMERIC(12,3) NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_sales_invoice_items PRIMARY KEY (id),
    CONSTRAINT fk_sales_invoice_items_tenant  FOREIGN KEY (tenant_id)  REFERENCES tenants (id),
    CONSTRAINT fk_sales_invoice_items_invoice FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id) ON DELETE CASCADE,
    -- If sales history exists, product deletion is blocked
    CONSTRAINT fk_sales_invoice_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT ck_sales_invoice_items_quantity   CHECK (quantity > 0),
    CONSTRAINT ck_sales_invoice_items_unit_price CHECK (unit_price >= 0),
    CONSTRAINT ck_sales_invoice_items_returned   CHECK (returned_quantity >= 0 AND returned_quantity <= quantity)
);
CREATE INDEX ix_sales_invoice_items_invoice ON sales_invoice_items (invoice_id);
CREATE INDEX ix_sales_invoice_items_product ON sales_invoice_items (product_id);
```

### 19. `invoice_item_stock_allocations`

```sql
-- FIFO: which stock layer supplied how much quantity at what cost for which invoice line
-- Many-to-Many link between sales_invoice_items and stock_layers
CREATE TABLE invoice_item_stock_allocations (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id          BIGINT        NOT NULL,
    invoice_item_id    BIGINT        NOT NULL,
    stock_layer_id     BIGINT        NOT NULL,
    quantity           NUMERIC(12,3) NOT NULL,
    unit_cost          NUMERIC(14,2) NOT NULL,             -- Copy of the layer's purchase_unit_cost (COGS)
    returned_quantity  NUMERIC(12,3) NOT NULL DEFAULT 0,
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_invoice_item_stock_allocations PRIMARY KEY (id),
    CONSTRAINT fk_allocations_tenant       FOREIGN KEY (tenant_id)       REFERENCES tenants (id),
    CONSTRAINT fk_allocations_invoice_item FOREIGN KEY (invoice_item_id) REFERENCES sales_invoice_items (id) ON DELETE CASCADE,
    CONSTRAINT fk_allocations_stock_layer  FOREIGN KEY (stock_layer_id)  REFERENCES stock_layers (id) ON DELETE RESTRICT,
    CONSTRAINT ck_allocations_quantity CHECK (quantity > 0),
    CONSTRAINT ck_allocations_returned CHECK (returned_quantity >= 0 AND returned_quantity <= quantity)
);
CREATE INDEX ix_allocations_invoice_item ON invoice_item_stock_allocations (invoice_item_id);
```

---

## Module 11: Customer Payment

### 20. `payment_methods`

```sql
CREATE TABLE payment_methods (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT      NOT NULL,
    name        VARCHAR(50) NOT NULL,              -- Cash, bKash, Card...
    status      VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_payment_methods PRIMARY KEY (id),
    CONSTRAINT fk_payment_methods_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    CONSTRAINT ck_payment_methods_status CHECK (status IN ('active', 'inactive'))
);
CREATE UNIQUE INDEX uq_payment_methods_tenant_name ON payment_methods (tenant_id, LOWER(name));
```

### 21. `customer_payments`

```sql
CREATE TABLE customer_payments (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id          BIGINT        NOT NULL,
    invoice_id         BIGINT        NOT NULL,
    customer_id        BIGINT        NOT NULL,     -- Must equal the invoice's customer_id (app level)
    payment_method_id  BIGINT        NOT NULL,
    amount             NUMERIC(14,2) NOT NULL,
    payment_date       DATE          NOT NULL,
    note               TEXT          NULL,         -- Note / transaction reference
    created_by         BIGINT        NULL,
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_customer_payments PRIMARY KEY (id),
    CONSTRAINT fk_customer_payments_tenant     FOREIGN KEY (tenant_id)         REFERENCES tenants (id),
    CONSTRAINT fk_customer_payments_invoice    FOREIGN KEY (invoice_id)        REFERENCES sales_invoices (id) ON DELETE RESTRICT,
    CONSTRAINT fk_customer_payments_customer   FOREIGN KEY (customer_id)       REFERENCES customers (id)      ON DELETE RESTRICT,
    CONSTRAINT fk_customer_payments_method     FOREIGN KEY (payment_method_id) REFERENCES payment_methods (id),
    CONSTRAINT fk_customer_payments_created_by FOREIGN KEY (created_by)        REFERENCES users (id),
    CONSTRAINT ck_customer_payments_amount CHECK (amount > 0)
);
CREATE INDEX ix_customer_payments_invoice       ON customer_payments (invoice_id);
CREATE INDEX ix_customer_payments_customer_date ON customer_payments (customer_id, payment_date DESC);
CREATE INDEX ix_customer_payments_tenant_date   ON customer_payments (tenant_id, payment_date);
```

---

## Module 12: Sales Return and Wastage

### 22. `sales_returns`

```sql
CREATE TABLE sales_returns (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id            BIGINT        NOT NULL,
    return_no            VARCHAR(30)   NOT NULL,   -- Auto-generated
    invoice_id           BIGINT        NOT NULL,
    customer_id          BIGINT        NOT NULL,   -- Must equal the invoice's customer_id (app level)
    return_date          DATE          NOT NULL,
    return_value         NUMERIC(14,2) NOT NULL DEFAULT 0,
    due_adjusted_amount  NUMERIC(14,2) NOT NULL DEFAULT 0,
    refund_amount        NUMERIC(14,2) NOT NULL DEFAULT 0,
    refund_method_id     BIGINT        NULL,
    note                 TEXT          NULL,
    created_by           BIGINT        NULL,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_sales_returns PRIMARY KEY (id),
    CONSTRAINT fk_sales_returns_tenant        FOREIGN KEY (tenant_id)        REFERENCES tenants (id),
    CONSTRAINT fk_sales_returns_invoice       FOREIGN KEY (invoice_id)       REFERENCES sales_invoices (id) ON DELETE RESTRICT,
    CONSTRAINT fk_sales_returns_customer      FOREIGN KEY (customer_id)      REFERENCES customers (id),
    CONSTRAINT fk_sales_returns_refund_method FOREIGN KEY (refund_method_id) REFERENCES payment_methods (id),
    CONSTRAINT fk_sales_returns_created_by    FOREIGN KEY (created_by)       REFERENCES users (id),
    CONSTRAINT uq_sales_returns_tenant_no UNIQUE (tenant_id, return_no)
);
CREATE INDEX ix_sales_returns_tenant_date ON sales_returns (tenant_id, return_date DESC);
```

### 23. `sales_return_items`

```sql
CREATE TABLE sales_return_items (
    id               BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id        BIGINT        NOT NULL,
    return_id        BIGINT        NOT NULL,
    invoice_item_id  BIGINT        NOT NULL,
    product_id       BIGINT        NOT NULL,
    quantity         NUMERIC(12,3) NOT NULL,
    return_type      VARCHAR(20)   NOT NULL,
    return_value     NUMERIC(14,2) NOT NULL,
    loss_amount      NUMERIC(14,2) NOT NULL DEFAULT 0,  -- Equals purchase cost when Wastage; 0 when Restock
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_sales_return_items PRIMARY KEY (id),
    CONSTRAINT fk_sales_return_items_tenant       FOREIGN KEY (tenant_id)       REFERENCES tenants (id),
    CONSTRAINT fk_sales_return_items_return       FOREIGN KEY (return_id)       REFERENCES sales_returns (id) ON DELETE CASCADE,
    CONSTRAINT fk_sales_return_items_invoice_item FOREIGN KEY (invoice_item_id) REFERENCES sales_invoice_items (id),
    CONSTRAINT fk_sales_return_items_product      FOREIGN KEY (product_id)      REFERENCES products (id),
    CONSTRAINT ck_sales_return_items_quantity CHECK (quantity > 0),
    CONSTRAINT ck_sales_return_items_type     CHECK (return_type IN ('restock', 'wastage'))
);
CREATE INDEX ix_sales_return_items_return ON sales_return_items (return_id);
-- Wastage list and wastage loss by period
CREATE INDEX ix_sales_return_items_wastage ON sales_return_items (tenant_id, created_at DESC)
    WHERE return_type = 'wastage';
```

---

## Module 13: Expense

### 24. `expense_categories`

```sql
CREATE TABLE expense_categories (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT       NOT NULL,
    name        VARCHAR(100) NOT NULL,
    status      VARCHAR(20)  NOT NULL DEFAULT 'active',
    position    INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_expense_categories PRIMARY KEY (id),
    CONSTRAINT fk_expense_categories_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    CONSTRAINT ck_expense_categories_status CHECK (status IN ('active', 'inactive'))
);
CREATE UNIQUE INDEX uq_expense_categories_tenant_name ON expense_categories (tenant_id, LOWER(name));
CREATE INDEX ix_expense_categories_tenant_position ON expense_categories (tenant_id, position);
```

### 25. `expenses`

```sql
CREATE TABLE expenses (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id            BIGINT        NOT NULL,
    expense_category_id  BIGINT        NOT NULL,
    title                VARCHAR(150)  NOT NULL,
    amount               NUMERIC(14,2) NOT NULL,
    expense_date         DATE          NOT NULL,
    note                 TEXT          NULL,
    created_by           BIGINT        NULL,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_expenses PRIMARY KEY (id),
    CONSTRAINT fk_expenses_tenant     FOREIGN KEY (tenant_id)           REFERENCES tenants (id),
    CONSTRAINT fk_expenses_category   FOREIGN KEY (expense_category_id) REFERENCES expense_categories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_expenses_created_by FOREIGN KEY (created_by)          REFERENCES users (id),
    CONSTRAINT ck_expenses_amount CHECK (amount > 0)
);
-- Expense list, date filter, recent expenses, expense report
CREATE INDEX ix_expenses_tenant_date ON expenses (tenant_id, expense_date DESC);
```

---

## End: COMMIT

```sql
COMMIT;
```

---

## Summary

| Topic | Count |
|---|---|
| Tables | 25 |
| Foreign Keys | 51 (all relationships in the ERD) |
| Indexes from index planning | 38 (including those created from UNIQUE constraints, excluding Primary Keys) |
