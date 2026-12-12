# ERD Diagram for Module 2 + Core Biz Tables

> Basis: `database_planning.md` and `database_index_planning.md`.
> Database: PostgreSQL 16.
> Multi-tenant: almost every table has a `tenant_id` (except `menus` and `role_default_menus`).

```mermaid
erDiagram
    %% ==============================
    %% MODULE 2 — USER AND ROLE MANAGEMENT
    %% ==============================

    tenants ||--o{ users : "A tenant has many users"
    tenants ||--o{ business_settings : "A tenant has one settings row"
    tenants ||--o{ user_menus : "User-menu mapping"

    users ||--o{ password_reset_otps : "User's OTP records"
    users ||--o{ token_blacklist : "User's blacklisted tokens"
    users ||--o{ user_menus : "User's menu access"
    users ||--o{ stock_layers : "Stock creator user"
    users ||--o{ sales_invoices : "Invoice creator"
    users ||--o{ customer_payments : "Payment collector"
    users ||--o{ sales_returns : "Return creator"
    users ||--o{ expenses : "Expense creator"

    menus ||--o{ user_menus : "Menu's user mapping"
    menus ||--o{ role_default_menus : "Role's default menu"

    role_default_menus ||--|| menus : "Role's default menu"
    role_default_menus ||--o{ user_menus : "Copied to new users"

    %% ==============================
    %% PRODUCT AND INVENTORY
    %% ==============================

    tenants ||--o{ colors : "Tenant's colors"
    tenants ||--o{ units : "Tenant's units"
    tenants ||--o{ sizes : "Tenant's sizes"
    tenants ||--o{ weights : "Tenant's weights"
    tenants ||--o{ categories : "Tenant's categories"

    categories ||--o{ products : "Category's products"
    units ||--o{ products : "Unit's products"
    colors ||--o{ products : "Color's products"
    sizes ||--o{ products : "Size's products"

    products ||--o{ stock_layers : "Product's FIFO layers"
    products ||--o{ sales_invoice_items : "Product's sales items"
    products ||--o{ sales_return_items : "Product's return items"

    tenants ||--o{ products : "Tenant's products"
    tenants ||--o{ stock_layers : "Tenant's stock layers"

    %% ==============================
    %% CUSTOMER AND SALES
    %% ==============================

    tenants ||--o{ customers : "Tenant's customers"
    customers ||--o{ sales_invoices : "Customer's invoices"
    customers ||--o{ customer_payments : "Customer's payments"
    customers ||--o{ sales_returns : "Customer's returns"

    tenants ||--o{ sales_invoices : "Tenant's invoices"
    sales_invoices ||--o{ sales_invoice_items : "Invoice's items"
    sales_invoices ||--o{ customer_payments : "Invoice's payments"
    sales_invoices ||--o{ sales_returns : "Invoice's returns"

    sales_invoice_items ||--o{ invoice_item_stock_allocations : "Line's stock allocation"
    stock_layers ||--o{ invoice_item_stock_allocations : "Stock layer allocation"

    tenants ||--o{ sales_invoice_items : "Tenant's sales items"
    tenants ||--o{ invoice_item_stock_allocations : "Tenant's allocations"

    %% ==============================
    %% PAYMENT METHODS
    %% ==============================

    tenants ||--o{ payment_methods : "Tenant's payment methods"
    payment_methods ||--o{ customer_payments : "Payment method's payments"
    payment_methods ||--o{ sales_returns : "Refund method"

    %% ==============================
    %% RETURNS
    %% ==============================

    sales_returns ||--o{ sales_return_items : "Return's items"
    sales_invoice_items ||--o{ sales_return_items : "Returned lines"

    tenants ||--o{ sales_returns : "Tenant's returns"
    tenants ||--o{ sales_return_items : "Tenant's return items"

    %% ==============================
    %% EXPENSES
    %% ==============================

    tenants ||--o{ expense_categories : "Tenant's expense categories"
    expense_categories ||--o{ expenses : "Category's expenses"

    tenants ||--o{ expenses : "Tenant's expenses"

    %% ==============================
    %% TABLE DEFINITIONS (Attributes)
    %% ==============================

    tenants {
        BIGINT id PK
        VARCHAR status
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    users {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
        VARCHAR status
        TIMESTAMPTZ last_login_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    password_reset_otps {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR otp_hash
        TIMESTAMPTZ expires_at
        SMALLINT attempts
        TIMESTAMPTZ verified_at
        TIMESTAMPTZ used_at
        TIMESTAMPTZ created_at
    }

    token_blacklist {
        BIGINT id PK
        VARCHAR jti UK
        BIGINT user_id FK
        TIMESTAMPTZ expires_at
        TIMESTAMPTZ created_at
    }

    menus {
        BIGINT id PK
        VARCHAR name
        BIGINT parent_id FK
        INTEGER position
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    user_menus {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT user_id FK
        BIGINT menu_id FK
        TIMESTAMPTZ created_at
    }

    role_default_menus {
        BIGINT id PK
        VARCHAR role
        BIGINT menu_id FK
        TIMESTAMPTZ created_at
    }

    business_settings {
        BIGINT id PK
        BIGINT tenant_id UK FK
        VARCHAR logo_url
        VARCHAR business_name
        VARCHAR email
        VARCHAR phone
        TEXT address
        NUMERIC vat_percentage
        NUMERIC lowest_quantity
        CHAR currency_code
        VARCHAR invoice_type
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    colors {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    units {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    sizes {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    weights {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    categories {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        VARCHAR image_url
        INTEGER position
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    products {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR code UK
        VARCHAR name
        BIGINT category_id FK
        BIGINT unit_id FK
        BIGINT color_id FK
        BIGINT size_id FK
        NUMERIC sales_price
        VARCHAR image_url
        VARCHAR status
        INTEGER position
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    stock_layers {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT product_id FK
        NUMERIC purchase_unit_cost
        NUMERIC quantity
        NUMERIC remaining_quantity
        DATE stock_date
        BIGINT created_by FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    customers {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name
        VARCHAR phone UK
        BOOLEAN is_walk_in
        NUMERIC total_sale
        NUMERIC total_paid
        NUMERIC total_due
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    sales_invoices {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR invoice_no UK
        BIGINT customer_id FK
        DATE invoice_date
        VARCHAR status
        VARCHAR payment_status
        NUMERIC sub_total
        NUMERIC invoice_discount_amount
        NUMERIC taxable_amount
        NUMERIC vat_rate
        NUMERIC vat_amount
        NUMERIC grand_total
        NUMERIC paid_amount
        NUMERIC return_amount
        NUMERIC refund_amount
        NUMERIC due_amount
        TEXT note
        TIMESTAMPTZ completed_at
        BIGINT created_by FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    sales_invoice_items {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT invoice_id FK
        BIGINT product_id FK
        NUMERIC quantity
        NUMERIC unit_price
        NUMERIC line_gross
        NUMERIC line_discount_amount
        NUMERIC line_total
        NUMERIC returned_quantity
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    invoice_item_stock_allocations {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT invoice_item_id FK
        BIGINT stock_layer_id FK
        NUMERIC quantity
        NUMERIC unit_cost
        NUMERIC returned_quantity
        TIMESTAMPTZ created_at
    }

    payment_methods {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        VARCHAR status
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    customer_payments {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT invoice_id FK
        BIGINT customer_id FK
        BIGINT payment_method_id FK
        NUMERIC amount
        DATE payment_date
        TEXT note
        BIGINT created_by FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    sales_returns {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR return_no UK
        BIGINT invoice_id FK
        BIGINT customer_id FK
        DATE return_date
        NUMERIC return_value
        NUMERIC due_adjusted_amount
        NUMERIC refund_amount
        BIGINT refund_method_id FK
        TEXT note
        BIGINT created_by FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    sales_return_items {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT return_id FK
        BIGINT invoice_item_id FK
        BIGINT product_id FK
        NUMERIC quantity
        VARCHAR return_type
        NUMERIC return_value
        NUMERIC loss_amount
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    expense_categories {
        BIGINT id PK
        BIGINT tenant_id FK
        VARCHAR name UK
        VARCHAR status
        INTEGER position
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    expenses {
        BIGINT id PK
        BIGINT tenant_id FK
        BIGINT expense_category_id FK
        VARCHAR title
        NUMERIC amount
        DATE expense_date
        TEXT note
        BIGINT created_by FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
```

---

## Summary of Key ERD Relationships

| Relationship | Type | Reason |
|--------------|------|--------|
| `tenants` → `users` | 1:N | A tenant can have many users |
| `tenants` → almost every table | 1:N | To keep multi-tenant data separate |
| `users` → `password_reset_otps` | 1:N | To track password reset OTPs |
| `users` → `token_blacklist` | 1:N | To keep logged-out JWT tokens blacklisted |
| `users` → `user_menus` | 1:N | Menu access mapping per role |
| `menus` → `user_menus` | 1:N | Menu hierarchy and access control |
| `categories` → `products` | 1:N | To keep products categorized |
| `products` → `stock_layers` | 1:N | FIFO stock layer/batch management |
| `sales_invoices` → `sales_invoice_items` | 1:N | Each item line of an invoice |
| `sales_invoice_items` → `invoice_item_stock_allocations` | 1:N | How much stock was consumed from which layer |
| `customers` → `sales_invoices` | 1:N | To keep track of all of a customer's invoices |
| `sales_returns` → `sales_return_items` | 1:N | Each returned item |
| `expense_categories` → `expenses` | 1:N | To group expenses by category |

---

## File location

This ERD diagram is saved in `Product_Engineering/erd_diagram.md`. Open it in a viewer that supports Mermaid to see the full diagram.
