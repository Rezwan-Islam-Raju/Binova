# Database Planning

> Database: PostgreSQL. This is a multi-tenant application, so almost every table has `tenant_id` — except `menus` and `role_default_menus` (those are single, system-wide).

## Table List

| # | Table | Purpose | Module |
|---|---|---|---|
| 1 | `tenants` | The root record of each tenant (business/company). Every other table links to it. | 1, 2 |
| 2 | `users` | User info: Name, Email, Password (hash), Role (Admin / Manager / Salesman), Status (Active / Inactive). | 1, 2 |
| 3 | `password_reset_otps` | The 4-digit OTP sent for forgot/reset password, its expiry, and whether it was verified. | 1 |
| 4 | `token_blacklist` | Stores logged-out JWT tokens so they stop working after logout. | 1 |
| 5 | `menus` | The list of all system menus. | 3 |
| 6 | `user_menus` | Tagging of which user can access which menu. | 3 |
| 7 | `role_default_menus` | Default menus per role (Admin / Manager / Salesman). Copied into `user_menus` when a new user is created. | 3 |
| 8 | `business_settings` | Per-tenant settings: Logo, Business Name, Email, Phone, Address, VAT %, Lowest Quantity, Currency Code, Invoice Type. | 4 |
| 9 | `colors` | List of product colors. | 5 |
| 10 | `units` | List of product units. | 5 |
| 11 | `sizes` | List of product sizes. | 5 |
| 12 | `weights` | List of product weights. | 5 |
| 13 | `categories` | Product categories: Name, Image (optional), Position. | 6 |
| 14 | `products` | Products: Code (auto), Name, Category, Unit / Color / Size, Sales Price, Image (optional), Status, Position. | 7 |
| 15 | `stock_layers` | FIFO stock layers/batches: Product, Purchase Unit Cost, Quantity, Remaining Quantity, Stock Date. Stock history is also read from here. | 8 |
| 16 | `customers` | Customers: Name, Phone, Total Sale, Total Paid, Total Due, whether Walk-in. | 9 |
| 17 | `sales_invoices` | Core invoice info: Customer, Status, Payment Status, Sub Total, Invoice Discount, Taxable, VAT Rate, VAT Amount, Grand Total, Paid, Return Amount, Refund, Due. | 10 |
| 18 | `sales_invoice_items` | Each product line of an invoice: Product, Quantity, Unit Price, Line Gross, Line Discount, Line Total. | 10 |
| 19 | `invoice_item_stock_allocations` | Which invoice line drew how much quantity from which stock layer, at what Unit Cost. COGS, profit, restock and wastage loss are all computed from here. | 8, 10, 12 |
| 20 | `payment_methods` | List of payment methods: Cash, bKash, Card, etc. | 11 |
| 21 | `customer_payments` | Each customer payment against an invoice: Invoice, Customer, Amount, Payment Method, Date. Customer payment history also comes from here. | 9, 11 |
| 22 | `sales_returns` | Core info of each return: Invoice, Return Value, Due Adjustment, Refund Amount, Date. | 12 |
| 23 | `sales_return_items` | Each returned item: Invoice Item, Quantity, Type (Restock / Wastage), Return Value, Loss Amount (for Wastage). The wastage list comes from here. | 12 |
| 24 | `expense_categories` | Expense categories: Name (unique), Status, Position. | 13 |
| 25 | `expenses` | Expenses: Title, Category, Amount, Expense Date, Note. | 13 |

> Dashboard (module 14) and reports (module 15) need no separate tables. Every figure is derived from the tables above.

---

## Column Details per Table

### General Rules

- **Primary Key:** every table's `id` is `BIGINT GENERATED ALWAYS AS IDENTITY` (auto-increment).
- **Money amounts:** all amounts are `NUMERIC(14,2)`. Float is never used, so calculations stay correct.
- **Quantities:** `NUMERIC(12,3)`, so decimal quantities like kg/liters are supported.
- **Status / Type columns:** `VARCHAR(20)` + a `CHECK` constraint limits the allowed values.
- **Timestamps:** `TIMESTAMPTZ` (timezone-aware).
- **Case-insensitive uniqueness:** `UNIQUE (tenant_id, LOWER(name))`.
- **Timestamps:** every table below has these two columns (not repeated per table):

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | When the record was created |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | When the record was last updated |

---

### 1. `tenants`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Tenant id |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Whether the tenant is active |

### 2. `users`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | User id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant the user belongs to |
| `name` | VARCHAR(100) | NOT NULL | User's name |
| `email` | VARCHAR(150) | NOT NULL, UNIQUE (LOWER(email)) | Login email; cannot be changed |
| `password_hash` | VARCHAR(255) | NOT NULL | Hashed password (bcrypt/argon2) |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT 'admin', CHECK IN ('admin','manager','salesman') | User's role |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Inactive users cannot log in |
| `last_login_at` | TIMESTAMPTZ | NULL | Last login time |

### 3. `password_reset_otps`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `user_id` | BIGINT | NOT NULL, FK → users.id, ON DELETE CASCADE | Whose OTP this is |
| `otp_hash` | VARCHAR(255) | NOT NULL | Hash of the 4-digit OTP (the OTP itself is never stored) |
| `expires_at` | TIMESTAMPTZ | NOT NULL | When the OTP expires |
| `attempts` | SMALLINT | NOT NULL, DEFAULT 0 | How many wrong OTPs were entered (to stop brute force) |
| `verified_at` | TIMESTAMPTZ | NULL | When the OTP was verified |
| `used_at` | TIMESTAMPTZ | NULL | When it was used in a password reset; cannot be used more than once |

### 4. `token_blacklist`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `jti` | VARCHAR(64) | NOT NULL, UNIQUE | JWT's unique id (jti claim) |
| `user_id` | BIGINT | NOT NULL, FK → users.id, ON DELETE CASCADE | Whose token this is |
| `expires_at` | TIMESTAMPTZ | NOT NULL | Token expiry; the record can be deleted after this |

### 5. `menus`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Menu id |
| `name` | VARCHAR(100) | NOT NULL | Menu name (e.g. "Products") |
| `parent_id` | BIGINT | NULL, FK → menus.id | Parent menu if this is a sub-menu |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Menu order |

### 6. `user_menus`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `user_id` | BIGINT | NOT NULL, FK → users.id, ON DELETE CASCADE | Which user |
| `menu_id` | BIGINT | NOT NULL, FK → menus.id | Which menu access |
| — | — | UNIQUE (user_id, menu_id) | The same menu cannot be granted to the same user twice |

### 7. `role_default_menus`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `role` | VARCHAR(20) | NOT NULL, CHECK IN ('admin','manager','salesman') | Which role's default |
| `menu_id` | BIGINT | NOT NULL, FK → menus.id | Default menu |
| — | — | UNIQUE (role, menu_id) | The same menu cannot appear twice for the same role |

### 8. `business_settings`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `tenant_id` | BIGINT | NOT NULL, UNIQUE, FK → tenants.id | One settings row per tenant |
| `logo_url` | VARCHAR(500) | NULL | Logo file path/URL |
| `business_name` | VARCHAR(150) | NOT NULL | Business name |
| `email` | VARCHAR(150) | NULL | Business email |
| `phone` | VARCHAR(20) | NULL | Business phone |
| `address` | TEXT | NULL | Business address |
| `vat_percentage` | NUMERIC(5,2) | NOT NULL, DEFAULT 0, CHECK (0–100) | VAT % used on invoices |
| `lowest_quantity` | NUMERIC(12,3) | NOT NULL, DEFAULT 0 | Low-stock threshold |
| `currency_code` | CHAR(3) | NOT NULL, DEFAULT 'BDT' | Currency code (ISO 4217) |
| `invoice_type` | VARCHAR(20) | NOT NULL, DEFAULT 'standard', CHECK IN ('standard','thermal') | Invoice PDF layout type |

### 9–12. `colors`, `units`, `sizes`, `weights`

> All four tables share the same structure.

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `name` | VARCHAR(50) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | Attribute name; case-insensitively unique |

### 13. `categories`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Category id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `name` | VARCHAR(100) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | Category name |
| `image_url` | VARCHAR(500) | NULL | Category image (optional) |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Drag & drop order |

### 14. `products`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Product id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `code` | VARCHAR(30) | NOT NULL, UNIQUE (tenant_id, code) | Auto-generated unique code |
| `name` | VARCHAR(150) | NOT NULL | Product name |
| `category_id` | BIGINT | NOT NULL, FK → categories.id, ON DELETE RESTRICT | Category; blocks category deletion while products exist |
| `unit_id` | BIGINT | NULL, FK → units.id, ON DELETE RESTRICT | Unit |
| `color_id` | BIGINT | NULL, FK → colors.id, ON DELETE RESTRICT | Color |
| `size_id` | BIGINT | NULL, FK → sizes.id, ON DELETE RESTRICT | Size |
| `sales_price` | NUMERIC(14,2) | NOT NULL, CHECK (>= 0) | Selling price |
| `image_url` | VARCHAR(500) | NULL | Product image (optional) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Active / Inactive |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Drag & drop order |

### 15. `stock_layers`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Layer/batch id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `product_id` | BIGINT | NOT NULL, FK → products.id, ON DELETE RESTRICT | Which product's stock |
| `purchase_unit_cost` | NUMERIC(14,2) | NOT NULL, CHECK (>= 0) | Purchase cost per unit |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | Total quantity added |
| `remaining_quantity` | NUMERIC(12,3) | NOT NULL, CHECK (0 ≤ remaining ≤ quantity) | Quantity not yet sold; Edit/Delete blocked when `remaining < quantity` |
| `stock_date` | DATE | NOT NULL | Stock-in date; drives FIFO order |
| `created_by` | BIGINT | NULL, FK → users.id | Who added the stock |

### 16. `customers`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Customer id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `name` | VARCHAR(100) | NOT NULL | Customer name |
| `phone` | VARCHAR(20) | NULL, UNIQUE (tenant_id, phone) | Phone number |
| `is_walk_in` | BOOLEAN | NOT NULL, DEFAULT false | Whether this is the default Walk-in Customer; only one per tenant |
| `total_sale` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total sales (updated by the system) |
| `total_paid` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total paid (updated by the system) |
| `total_due` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total due (updated by the system) |

### 17. `sales_invoices`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Invoice id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `invoice_no` | VARCHAR(30) | NOT NULL, UNIQUE (tenant_id, invoice_no) | Auto-generated invoice number |
| `customer_id` | BIGINT | NOT NULL, FK → customers.id, ON DELETE RESTRICT | Whose invoice |
| `invoice_date` | DATE | NOT NULL | Invoice date |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'draft', CHECK IN ('draft','completed','returned') | Invoice status |
| `payment_status` | VARCHAR(20) | NOT NULL, DEFAULT 'unpaid', CHECK IN ('unpaid','partial','paid','settled') | Payment status |
| `sub_total` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Sum of all lines' Line Total |
| `invoice_discount_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Whole-invoice discount |
| `taxable_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | sub_total − invoice_discount_amount |
| `vat_rate` | NUMERIC(5,2) | NOT NULL, DEFAULT 0 | VAT % at invoice creation time (old invoices stay correct even if settings change later) |
| `vat_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | taxable_amount × vat_rate ÷ 100 |
| `grand_total` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | taxable_amount + vat_amount |
| `paid_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total paid |
| `return_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total return value |
| `refund_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total refunded |
| `due_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | grand_total − return_amount − (paid_amount − refund_amount) |
| `note` | TEXT | NULL | Invoice note |
| `completed_at` | TIMESTAMPTZ | NULL | When it was completed |
| `created_by` | BIGINT | NULL, FK → users.id | Who created the invoice |

### 18. `sales_invoice_items`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Line id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `invoice_id` | BIGINT | NOT NULL, FK → sales_invoices.id, ON DELETE CASCADE | Which invoice's line |
| `product_id` | BIGINT | NOT NULL, FK → products.id, ON DELETE RESTRICT | Which product |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | Sold quantity |
| `unit_price` | NUMERIC(14,2) | NOT NULL, CHECK (>= 0) | Per-unit price at sale time |
| `line_gross` | NUMERIC(14,2) | NOT NULL | quantity × unit_price |
| `line_discount_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Line discount |
| `line_total` | NUMERIC(14,2) | NOT NULL | line_gross − line_discount_amount |
| `returned_quantity` | NUMERIC(12,3) | NOT NULL, DEFAULT 0, CHECK (<= quantity) | How much of this line has been returned |

### 19. `invoice_item_stock_allocations`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `invoice_item_id` | BIGINT | NOT NULL, FK → sales_invoice_items.id, ON DELETE CASCADE | Which invoice line |
| `stock_layer_id` | BIGINT | NOT NULL, FK → stock_layers.id, ON DELETE RESTRICT | Which layer stock was drawn from |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | How much from this layer |
| `unit_cost` | NUMERIC(14,2) | NOT NULL | That layer's purchase cost (kept for COGS math) |
| `returned_quantity` | NUMERIC(12,3) | NOT NULL, DEFAULT 0, CHECK (<= quantity) | How much of this allocation was returned |

### 20. `payment_methods`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Method id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `name` | VARCHAR(50) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | Method name (Cash, bKash, Card...) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Active / Inactive |

### 21. `customer_payments`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Payment id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `invoice_id` | BIGINT | NOT NULL, FK → sales_invoices.id, ON DELETE RESTRICT | Against which invoice |
| `customer_id` | BIGINT | NOT NULL, FK → customers.id, ON DELETE RESTRICT | Which customer; must match the invoice's customer |
| `payment_method_id` | BIGINT | NOT NULL, FK → payment_methods.id | Payment method |
| `amount` | NUMERIC(14,2) | NOT NULL, CHECK (> 0) | Payment amount |
| `payment_date` | DATE | NOT NULL | Payment date |
| `note` | TEXT | NULL | Note / transaction reference |
| `created_by` | BIGINT | NULL, FK → users.id | Who took the payment |

### 22. `sales_returns`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Return id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `return_no` | VARCHAR(30) | NOT NULL, UNIQUE (tenant_id, return_no) | Auto-generated return number |
| `invoice_id` | BIGINT | NOT NULL, FK → sales_invoices.id, ON DELETE RESTRICT | Which invoice is being returned |
| `customer_id` | BIGINT | NOT NULL, FK → customers.id | Which customer |
| `return_date` | DATE | NOT NULL | Return date |
| `return_value` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | Total value of returned items |
| `due_adjusted_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | How much was taken off Due |
| `refund_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | How much money was refunded to the customer |
| `refund_method_id` | BIGINT | NULL, FK → payment_methods.id | Which method the refund was paid through |
| `note` | TEXT | NULL | Return reason / note |
| `created_by` | BIGINT | NULL, FK → users.id | Who created the return |

### 23. `sales_return_items`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Record id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `return_id` | BIGINT | NOT NULL, FK → sales_returns.id, ON DELETE CASCADE | Which return's item |
| `invoice_item_id` | BIGINT | NOT NULL, FK → sales_invoice_items.id | Which invoice line is returned |
| `product_id` | BIGINT | NOT NULL, FK → products.id | Which product (easier reporting) |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK (> 0) | Returned quantity |
| `return_type` | VARCHAR(20) | NOT NULL, CHECK IN ('restock','wastage') | Restock or Wastage |
| `return_value` | NUMERIC(14,2) | NOT NULL | This item's return value |
| `loss_amount` | NUMERIC(14,2) | NOT NULL, DEFAULT 0 | For Wastage, the purchase-cost loss (from FIFO allocation); 0 for Restock |

### 24. `expense_categories`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Category id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `name` | VARCHAR(100) | NOT NULL, UNIQUE (tenant_id, LOWER(name)) | Category name |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active', CHECK IN ('active','inactive') | Active / Inactive |
| `position` | INTEGER | NOT NULL, DEFAULT 0 | Drag & drop order |

### 25. `expenses`

| Column | Data type | Properties | Purpose |
|---|---|---|---|
| `id` | BIGINT | PK, IDENTITY | Expense id |
| `tenant_id` | BIGINT | NOT NULL, FK → tenants.id | Which tenant |
| `expense_category_id` | BIGINT | NOT NULL, FK → expense_categories.id, ON DELETE RESTRICT | Which category's expense |
| `title` | VARCHAR(150) | NOT NULL | Expense title |
| `amount` | NUMERIC(14,2) | NOT NULL, CHECK (> 0) | Expense amount |
| `expense_date` | DATE | NOT NULL | Expense date |
| `note` | TEXT | NULL | Note |
| `created_by` | BIGINT | NULL, FK → users.id | Who added the expense |
