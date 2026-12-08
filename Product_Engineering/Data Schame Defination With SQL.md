# ডেটা স্কিমা ডেফিনেশন (SQL)

> **ডেটাবেস:** PostgreSQL 14 বা তার পরের ভার্সন।
>
> **ভিত্তি:**
> - [ডেটাবেস প্ল্যানিং.md](ডেটাবেস%20প্ল্যানিং.md): টেবিল, কলাম, ডেটা টাইপ, constraint
> - [ডেটাবেস Index প্ল্যানিং.md](ডেটাবেস%20Index%20প্ল্যানিং.md): ইনডেক্স
> - [Database_ERD](Database_ERD/index.html): FK ও cardinality
> - [Data_Flow_Diagram](Data_Flow_Diagram/index.html): কোন প্রসেস কোন টেবিলে লেখে বা পড়ে

## কীভাবে ব্যবহার করবেন

- নিচের SQL ব্লকগুলো **উপর থেকে নিচে এই ক্রমেই** চালাতে হবে। প্রতিটা টেবিল তার আগে তৈরি হওয়া টেবিলের উপর FK দিয়ে নির্ভর করে।
- পুরো স্ক্রিপ্ট একটা `BEGIN … COMMIT` ট্রানজেকশনের ভেতরে। কোথাও ভুল হলে কিছুই তৈরি হবে না।

## নামকরণ ও নিয়ম

| বিষয় | নিয়ম |
|---|---|
| Primary Key | `id BIGINT GENERATED ALWAYS AS IDENTITY` |
| টাকা | `NUMERIC(14,2)` |
| পরিমাণ | `NUMERIC(12,3)` |
| Status / Type | `VARCHAR(20)` + `CHECK` |
| Constraint-এর নাম | `pk_` primary key · `fk_` foreign key · `uq_` unique · `ck_` check |
| ইনডেক্সের নাম | `ix_` সাধারণ ইনডেক্স · `uq_` ইউনিক ইনডেক্স (Index প্ল্যানিং অনুযায়ী) |
| FK-এর `ON DELETE` | প্ল্যানে যা বলা আছে তাই: `CASCADE` বা `RESTRICT`। প্ল্যানে কিছু না বলা থাকলে PostgreSQL-এর ডিফল্ট `NO ACTION`, যা `RESTRICT`-এর মতোই ডিলিট আটকায় |
| `created_at` / `updated_at` | ডেটাবেসে শুধু `DEFAULT now()`। UPDATE-এর সময় `updated_at` সেট করবে SQLAlchemy (`onupdate=func.now()`); ডেটাবেসে কোনো trigger নেই |

**ডেটাবেস আটকাবে না, অ্যাপকে নিশ্চিত করতে হবে** (ERD-র "অ্যাপ লেভেলের নিয়ম" অনুযায়ী):
- একই টেন্যান্টের ভেতরেই সব সম্পর্ক। যেমন প্রোডাক্টের `category_id` অন্য টেন্যান্টের ক্যাটাগরি হতে পারবে না।
- পেমেন্ট আর রিটার্নের `customer_id` সংশ্লিষ্ট ইনভয়েসের `customer_id`-এর সমান হবে।
- Completed ইনভয়েসে কমপক্ষে একটা লাইন থাকবে।
- কোনো লাইনের মোট ফেরতের পরিমাণ বিক্রির পরিমাণের বেশি হবে না। একটা রেকর্ডের ভেতরে এটা ডেটাবেস নিজেই আটকায় (`returned_quantity <= quantity`)।

---

## ০. শুরু: ট্রানজেকশন

```sql
BEGIN;
```

---

## মডিউল ১–২: টেন্যান্ট, ইউজার ও অথেন্টিকেশন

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
-- Index: PK ছাড়া অতিরিক্ত কিছু নেই
```

### 2. `users`

```sql
CREATE TABLE users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id      BIGINT       NOT NULL,
    name           VARCHAR(100) NOT NULL,
    email          VARCHAR(150) NOT NULL,          -- পরিবর্তন করা যাবে না (অ্যাপ লেভেল)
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

-- কেস-ইনসেনসিটিভ ইউনিক ইমেইল; লগইন ও ফরগেট পাসওয়ার্ডের লুকআপ
CREATE UNIQUE INDEX uq_users_email ON users (LOWER(email));
-- Admin-এর ইউজার লিস্ট
CREATE INDEX ix_users_tenant ON users (tenant_id);
```

### 3. `password_reset_otps`

```sql
CREATE TABLE password_reset_otps (
    id           BIGINT GENERATED ALWAYS AS IDENTITY,
    user_id      BIGINT       NOT NULL,
    otp_hash     VARCHAR(255) NOT NULL,            -- ৪ ডিজিটের OTP-এর hash
    expires_at   TIMESTAMPTZ  NOT NULL,
    attempts     SMALLINT     NOT NULL DEFAULT 0,  -- ভুল চেষ্টার সংখ্যা
    verified_at  TIMESTAMPTZ  NULL,
    used_at      TIMESTAMPTZ  NULL,                -- একবার ব্যবহারের পর আর চলবে না
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_password_reset_otps PRIMARY KEY (id),
    CONSTRAINT fk_password_reset_otps_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_password_reset_otps_attempts CHECK (attempts >= 0)
);
-- Index: অতিরিক্ত কিছু নেই (টেবিল ছোট থাকবে)
```

### 4. `token_blacklist`

```sql
CREATE TABLE token_blacklist (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    jti         VARCHAR(64) NOT NULL,              -- JWT-এর jti claim
    user_id     BIGINT      NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,              -- এর পরে রেকর্ড মুছে ফেলা যাবে
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT pk_token_blacklist PRIMARY KEY (id),
    -- প্রতিটা API রিকোয়েস্টে এই ইউনিক ইনডেক্স দিয়েই চেক হবে
    CONSTRAINT uq_token_blacklist_jti UNIQUE (jti),
    CONSTRAINT fk_token_blacklist_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE
);
```

---

## মডিউল ৩: মেনু পারমিশন

### 5. `menus`

```sql
-- পুরো সিস্টেমের জন্য একটাই তালিকা (tenant_id নেই)
CREATE TABLE menus (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    name        VARCHAR(100) NOT NULL,
    parent_id   BIGINT       NULL,                 -- NULL = মূল মেনু, না হলে সাব-মেনু
    position    INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_menus PRIMARY KEY (id),
    CONSTRAINT fk_menus_parent FOREIGN KEY (parent_id) REFERENCES menus (id)
);
-- Index: অতিরিক্ত কিছু নেই (মেনু হাতে গোনা কয়েকটা)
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
    -- একই মেনু একই ইউজারকে দুবার না; লগইনে ইউজারের মেনু লোডও এই ইনডেক্সে
    CONSTRAINT uq_user_menus_user_menu UNIQUE (user_id, menu_id)
);
```

### 7. `role_default_menus`

```sql
-- পুরো সিস্টেমের জন্য একটাই তালিকা (tenant_id নেই)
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

## মডিউল ৪: বিজনেস সেটিংস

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
    -- প্রতি টেন্যান্টে একটাই সেটিংস (1 : 0..1)
    CONSTRAINT uq_business_settings_tenant UNIQUE (tenant_id),
    CONSTRAINT ck_business_settings_vat CHECK (vat_percentage BETWEEN 0 AND 100),
    CONSTRAINT ck_business_settings_invoice_type CHECK (invoice_type IN ('standard', 'thermal'))
);
```

---

## মডিউল ৫: প্রোডাক্ট অ্যাট্রিবিউটস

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

-- নোট: এখনও কোনো টেবিল weights-কে FK দিয়ে ব্যবহার করে না (ফিচার প্ল্যানিংয়ে খোলা প্রশ্ন)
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

## মডিউল ৬–৭: ক্যাটাগরি ও প্রোডাক্ট

### 13. `categories`

```sql
CREATE TABLE categories (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT       NOT NULL,
    name        VARCHAR(100) NOT NULL,
    image_url   VARCHAR(500) NULL,                 -- অপশনাল
    position    INTEGER      NOT NULL DEFAULT 0,   -- Drag & Drop ক্রম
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
    code         VARCHAR(30)   NOT NULL,           -- ব্যাকএন্ডে অটো-জেনারেটেড
    name         VARCHAR(150)  NOT NULL,
    category_id  BIGINT        NOT NULL,
    unit_id      BIGINT        NULL,
    color_id     BIGINT        NULL,
    size_id      BIGINT        NULL,
    sales_price  NUMERIC(14,2) NOT NULL,
    image_url    VARCHAR(500)  NULL,               -- অপশনাল
    status       VARCHAR(20)   NOT NULL DEFAULT 'active',
    position     INTEGER       NOT NULL DEFAULT 0, -- Drag & Drop ক্রম
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_products PRIMARY KEY (id),
    CONSTRAINT fk_products_tenant   FOREIGN KEY (tenant_id)   REFERENCES tenants (id),
    -- প্রোডাক্ট থাকলে ক্যাটাগরি / অ্যাট্রিবিউট ডিলিট আটকাবে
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

## মডিউল ৮: প্রোডাক্ট স্টক (FIFO)

### 15. `stock_layers`

```sql
CREATE TABLE stock_layers (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id           BIGINT        NOT NULL,
    product_id          BIGINT        NOT NULL,
    purchase_unit_cost  NUMERIC(14,2) NOT NULL,
    quantity            NUMERIC(12,3) NOT NULL,
    remaining_quantity  NUMERIC(12,3) NOT NULL,    -- তৈরির সময় = quantity
    stock_date          DATE          NOT NULL,    -- FIFO ক্রম
    created_by          BIGINT        NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_stock_layers PRIMARY KEY (id),
    CONSTRAINT fk_stock_layers_tenant     FOREIGN KEY (tenant_id)  REFERENCES tenants (id),
    CONSTRAINT fk_stock_layers_product    FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_layers_created_by FOREIGN KEY (created_by) REFERENCES users (id),
    CONSTRAINT ck_stock_layers_cost      CHECK (purchase_unit_cost >= 0),
    CONSTRAINT ck_stock_layers_quantity  CHECK (quantity > 0),
    -- remaining কখনও ০-এর নিচে বা quantity-র বেশি হবে না
    CONSTRAINT ck_stock_layers_remaining CHECK (remaining_quantity >= 0 AND remaining_quantity <= quantity)
);

-- FIFO-র মূল ইনডেক্স: শুধু যেসব লেয়ারে স্টক বাকি আছে
CREATE INDEX ix_stock_layers_fifo ON stock_layers (product_id, stock_date, id)
    INCLUDE (remaining_quantity)
    WHERE remaining_quantity > 0;
-- স্টক হিস্ট্রি ও স্টক রিপোর্টের তারিখ ফিল্টার
CREATE INDEX ix_stock_layers_tenant_date ON stock_layers (tenant_id, stock_date DESC);
```

---

## মডিউল ৯: কাস্টমার

### 16. `customers`

```sql
CREATE TABLE customers (
    id          BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id   BIGINT        NOT NULL,
    name        VARCHAR(100)  NOT NULL,
    phone       VARCHAR(20)   NULL,
    is_walk_in  BOOLEAN       NOT NULL DEFAULT false,
    total_sale  NUMERIC(14,2) NOT NULL DEFAULT 0,  -- সিস্টেম আপডেট করবে
    total_paid  NUMERIC(14,2) NOT NULL DEFAULT 0,  -- সিস্টেম আপডেট করবে
    total_due   NUMERIC(14,2) NOT NULL DEFAULT 0,  -- সিস্টেম আপডেট করবে
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_customers PRIMARY KEY (id),
    CONSTRAINT fk_customers_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    -- একই টেন্যান্টে একই ফোন দুবার না (NULL একাধিক থাকতে পারে)
    CONSTRAINT uq_customers_tenant_phone UNIQUE (tenant_id, phone)
);

-- প্রতি টেন্যান্টে একটাই Walk-in Customer
CREATE UNIQUE INDEX uq_customers_walk_in ON customers (tenant_id) WHERE is_walk_in = true;
-- কাস্টমার ডিউ লিস্ট, ড্যাশবোর্ডের ডিউ কাস্টমার, ডিউ রিপোর্ট
CREATE INDEX ix_customers_due ON customers (tenant_id, total_due DESC) WHERE total_due > 0;
```

---

## মডিউল ১০: সেলস ইনভয়েস

### 17. `sales_invoices`

```sql
CREATE TABLE sales_invoices (
    id                       BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id                BIGINT        NOT NULL,
    invoice_no               VARCHAR(30)   NOT NULL,          -- অটো-জেনারেটেড
    customer_id              BIGINT        NOT NULL,
    invoice_date             DATE          NOT NULL,
    status                   VARCHAR(20)   NOT NULL DEFAULT 'draft',
    payment_status           VARCHAR(20)   NOT NULL DEFAULT 'unpaid',
    sub_total                NUMERIC(14,2) NOT NULL DEFAULT 0, -- সব line_total-এর যোগফল
    invoice_discount_amount  NUMERIC(14,2) NOT NULL DEFAULT 0,
    taxable_amount           NUMERIC(14,2) NOT NULL DEFAULT 0, -- sub_total − invoice_discount_amount
    vat_rate                 NUMERIC(5,2)  NOT NULL DEFAULT 0, -- তৈরির সময়ের VAT %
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

-- ইনভয়েস লিস্ট, ড্যাশবোর্ডের রিসেন্ট ইনভয়েস
CREATE INDEX ix_sales_invoices_tenant_date ON sales_invoices (tenant_id, invoice_date DESC, id DESC);
-- ড্যাশবোর্ড ও রিপোর্ট: পিরিয়ড অনুযায়ী Completed ইনভয়েস, Draft/Completed-এর সংখ্যা
CREATE INDEX ix_sales_invoices_tenant_status_date ON sales_invoices (tenant_id, status, invoice_date);
-- কাস্টমারের ইনভয়েস লিস্ট; কাস্টমার ডিলিটের আগে চেক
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
    unit_price            NUMERIC(14,2) NOT NULL,           -- বিক্রির সময়ের দাম
    line_gross            NUMERIC(14,2) NOT NULL,           -- quantity × unit_price
    line_discount_amount  NUMERIC(14,2) NOT NULL DEFAULT 0,
    line_total            NUMERIC(14,2) NOT NULL,           -- line_gross − line_discount_amount
    returned_quantity     NUMERIC(12,3) NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_sales_invoice_items PRIMARY KEY (id),
    CONSTRAINT fk_sales_invoice_items_tenant  FOREIGN KEY (tenant_id)  REFERENCES tenants (id),
    CONSTRAINT fk_sales_invoice_items_invoice FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id) ON DELETE CASCADE,
    -- সেলস হিস্ট্রি থাকলে প্রোডাক্ট ডিলিট আটকাবে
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
-- FIFO: কোন ইনভয়েস লাইনে কোন স্টক লেয়ার থেকে কত পরিমাণ, কত cost-এ গেছে
-- sales_invoice_items ↔ stock_layers-এর Many-to-Many সংযোগ
CREATE TABLE invoice_item_stock_allocations (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id          BIGINT        NOT NULL,
    invoice_item_id    BIGINT        NOT NULL,
    stock_layer_id     BIGINT        NOT NULL,
    quantity           NUMERIC(12,3) NOT NULL,
    unit_cost          NUMERIC(14,2) NOT NULL,             -- লেয়ারের purchase_unit_cost-এর কপি (COGS)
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

## মডিউল ১১: কাস্টমার পেমেন্ট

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
    customer_id        BIGINT        NOT NULL,     -- ইনভয়েসের customer_id-এর সমান হবে (অ্যাপ লেভেল)
    payment_method_id  BIGINT        NOT NULL,
    amount             NUMERIC(14,2) NOT NULL,
    payment_date       DATE          NOT NULL,
    note               TEXT          NULL,         -- নোট / ট্রানজেকশন রেফারেন্স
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

## মডিউল ১২: সেল রিটার্ন ও ওয়েস্টেজ

### 22. `sales_returns`

```sql
CREATE TABLE sales_returns (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY,
    tenant_id            BIGINT        NOT NULL,
    return_no            VARCHAR(30)   NOT NULL,   -- অটো-জেনারেটেড
    invoice_id           BIGINT        NOT NULL,
    customer_id          BIGINT        NOT NULL,   -- ইনভয়েসের customer_id-এর সমান হবে (অ্যাপ লেভেল)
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
    loss_amount      NUMERIC(14,2) NOT NULL DEFAULT 0,  -- Wastage হলে ক্রয়মূল্যের সমান; Restock হলে 0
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
-- ওয়েস্টেজ লিস্ট ও পিরিয়ড অনুযায়ী ওয়েস্টেজ লস
CREATE INDEX ix_sales_return_items_wastage ON sales_return_items (tenant_id, created_at DESC)
    WHERE return_type = 'wastage';
```

---

## মডিউল ১৩: এক্সপেন্স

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
-- এক্সপেন্স লিস্ট, ডেট ফিল্টার, রিসেন্ট এক্সপেন্স, এক্সপেন্স রিপোর্ট
CREATE INDEX ix_expenses_tenant_date ON expenses (tenant_id, expense_date DESC);
```

---

## শেষ: COMMIT

```sql
COMMIT;
```

---

## সারাংশ

| বিষয় | সংখ্যা |
|---|---|
| টেবিল | ২৫ |
| Foreign Key | ৫১ (ERD-র সব সম্পর্ক) |
| Index প্ল্যানিংয়ের ইনডেক্স | ৩৮ (UNIQUE constraint থেকে তৈরি হওয়াগুলোসহ, Primary Key বাদে) |
