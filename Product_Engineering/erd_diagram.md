# মডিউল ২ + মূল biz টেবিলের ERD ডায়াগ্রাম

> ভিত্তি: `database_planning.md` ও `database_index_planning.md`।
> ডাটাবেজ: PostgreSQL 16।
> মাল্টি-টেন্যান্ট: تقریباً সব টেবিলে `tenant_id` থাকবে (`menus` ও `role_default_menus` বাদে)।

```mermaid
erDiagram
    %% ==============================
    %% মডিউল ২ — ইউজার আর রোল ম্যানেজমেন্ট
    %% ==============================

    tenants ||--o{ users : "একটি টেন্যান্টের অনেক ইউজার"
    tenants ||--o{ business_settings : "একটি টেন্যান্টের একটি সেটিংস"
    tenants ||--o{ user_menus : "ইউজার-মেনু ম্যাপিং"

    users ||--o{ password_reset_otps : "ইউজারের OTP রেকর্ড"
    users ||--o{ token_blacklist : "ইউজারের ব্ল্যাকলিস্টেড টোকেন"
    users ||--o{ user_menus : "ইউজারের মেনু অ্যাক্সেস"
    users ||--o{ stock_layers : "স্টক যোগকারী ইউজার"
    users ||--o{ sales_invoices : "ইনভয়েস তৈরিকারী"
    users ||--o{ customer_payments : "পেমিং গ্রহনকারী"
    users ||--o{ sales_returns : "রিটার্নকারী"
    users ||--o{ expenses : "খরচ যোগকারী"

    menus ||--o{ user_menus : "মেনুর ইউজার ম্যাপিং"
    menus ||--o{ role_default_menus : "রোলের ডিফল্ট মেনু"

    role_default_menus ||--|| menus : "রোলের ডিফল্ট মেনু"
    role_default_menus ||--o{ user_menus : "নতুন ইউজারে কপি করা হয়"

    %% ==============================
    %% প্রোডাক্ট ও ইনভেন্টরি
    %% ==============================

    tenants ||--o{ colors : "টেন্যান্টের কালার"
    tenants ||--o{ units : "টেন্যান্টের ইউনিট"
    tenants ||--o{ sizes : "টেন্যান্টের সাইজ"
    tenants ||--o{ weights : "টেন্যান্টের ওয়েট"
    tenants ||--o{ categories : "টেন্যান্টের ক্যাটাগরি"

    categories ||--o{ products : "ক্যাটাগরির প্রোডাক্ট"
    units ||--o{ products : "ইউনিটের প্রোডাক্ট"
    colors ||--o{ products : "কালারের প্রোডাক্ট"
    sizes ||--o{ products : "সাইজের প্রোডাক্ট"

    products ||--o{ stock_layers : "প্রোডাক্টের FIFO লেয়ার"
    products ||--o{ sales_invoice_items : "প্রোডাক্টের সেলস আইটেম"
    products ||--o{ sales_return_items : "প্রোডাক্টের রিটার্ন আইটেম"

    tenants ||--o{ products : "টেন্যান্টের প্রোডাক্ট"
    tenants ||--o{ stock_layers : "টেন্যান্টের স্টক লেয়ার"

    %% ==============================
    %% কাস্টমার ও সেলস
    %% ==============================

    tenants ||--o{ customers : "টেন্যান্টের কাস্টমার"
    customers ||--o{ sales_invoices : "কাস্টমারের ইনভয়েস"
    customers ||--o{ customer_payments : "কাস্টমারের পেমেন্ট"
    customers ||--o{ sales_returns : "কাস্টমারের রিটার্ন"

    tenants ||--o{ sales_invoices : "টেন্যান্টের ইনভয়েস"
    sales_invoices ||--o{ sales_invoice_items : "ইনভয়েসের আইটেম"
    sales_invoices ||--o{ customer_payments : "ইনভয়েসের পেমেন্ট"
    sales_invoices ||--o{ sales_returns : "ইনভয়েসের রিটার্ন"

    sales_invoice_items ||--o{ invoice_item_stock_allocations : "লাইনের স্টক বরাদ্দ"
    stock_layers ||--o{ invoice_item_stock_allocations : "স্টক লেয়ার বরাদ্দ"

    tenants ||--o{ sales_invoice_items : "টেন্যান্টের সেলস আইটেম"
    tenants ||--o{ invoice_item_stock_allocations : "টেন্যান্টের বরাদ্দ"

    %% ==============================
    %% পেমেন্ট মেথড
    %% ==============================

    tenants ||--o{ payment_methods : "টেন্যান্টের পেমেন্ট মেথড"
    payment_methods ||--o{ customer_payments : "পেমেন্ট মেথডের পেমেন্ট"
    payment_methods ||--o{ sales_returns : "রিফান্ড মেথড"

    %% ==============================
    %% রিটার্ন
    %% ==============================

    sales_returns ||--o{ sales_return_items : "রিটার্নের আইটেম"
    sales_invoice_items ||--o{ sales_return_items : "ফেরত হওয়া লাইন"

    tenants ||--o{ sales_returns : "টেন্যান্টের রিটার্ন"
    tenants ||--o{ sales_return_items : "টেন্যান্টের রিটার্ন আইটেম"

    %% ==============================
    %% এক্সপেন্স
    %% ==============================

    tenants ||--o{ expense_categories : "টেন্যান্টের এক্সপেন্স ক্যাটাগরি"
    expense_categories ||--o{ expenses : "ক্যাটাগরির এক্সপেন্স"

    tenants ||--o{ expenses : "টেন্যান্টের এক্সপেন্স"

    %% ==============================
    %% টেবিল ডেফিনিশন (Attributes)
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

## ERD-er প্রধান সম্পর্কের সারসংক্ষেপ

| সম্পর্ক | ধরন | কারণ |
|----------|------|--------|
| `tenants` → `users` | ১:N | একটা টেন্যান্টের অনেক ইউজার থাকতে পারে |
| `tenants` → почти সব টেবিল | ১:N | মাল্টি-টেন্যান্ট ডাটা আলাদা রাখতে |
| `users` → `password_reset_otps` | ১:N | পাসওয়ার্ড রিসেটের OTP ট্র্যাক করতে |
| `users` → `token_blacklist` | ১:N | লগআউট করা JWT টোকেন ব্ল্যাকলিস্ট রাখতে |
| `users` → `user_menus` | ১:N | রোল অনুযায়ী মেনু অ্যাক্সেস ম্যাপিং |
| `menus` → `user_menus` | ১:N | মেনু হিয়ারার্কি ও অ্যাক্সেস কন্ট্রোল |
| `categories` → `products` | ১:N | প্রোডাক্ট ক্যাটাগরিকৃত রাখতে |
| `products` → `stock_layers` | ১:N | FIFO স্টক লেয়ার/ব্যাচ রক্ষণাবেক্ষণ |
| `sales_invoices` → `sales_invoice_items` | ১:N | ইনভয়েসের প্রতিটি আইটেম লাইন |
| `sales_invoice_items` → `invoice_item_stock_allocations` | ১:N | কোন লেয়ার থেকে কত স্টক কাটলো |
| `customers` → `sales_invoices` | ১:N | কাস্টমারের সব ইনভয়েস হিসাব রাখতে |
| `sales_returns` → `sales_return_items` | ১:N | রিটার্নের প্রতিটি আইটেম |
| `expense_categories` → `expenses` | ১:N | খরচ ক্যাটাগরিতে গ্রুপ করতে |

---

## ফাইল সংরক্ষণ

এই ERD ডায়াগ্রামটি আপনি `Product_Engineering/erd_diagram.md` ফাইলে সেভ করে রেখেছেন। Mermaid সাপোর্ট করাビューয়ারে খুললে সম্পূর্ণ ডায়াগ্রাম দেখা যাবে।
