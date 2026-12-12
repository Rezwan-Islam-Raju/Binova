"""Module 13 — Expense categories and expenses.

Rules (sprint 12):
- Categories: unique name, Active / Inactive, reorder; delete returns 409 when expenses exist
- Expenses: new expense on an Inactive category is rejected, date & category filters, correct sum (total_amount)
"""

from __future__ import annotations

from tests.helpers import Shop, error_code


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


# ---------- Categories ----------


def test_expense_category_crud_and_unique_name(client, db) -> None:
    shop = _shop(client, db)
    created = shop.expense_category("Rent")
    assert created["status"] == "active"
    assert created["position"] == 1

    duplicate = shop.client.post("/api/v1/expense-categories", json={"name": " rent "}, headers=shop.headers)
    assert duplicate.status_code == 409
    assert error_code(duplicate) == "name_taken"

    renamed = shop.client.patch(f"/api/v1/expense-categories/{created['id']}", json={"name": "Shop Rent"}, headers=shop.headers)
    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Shop Rent"

    assert shop.client.delete(f"/api/v1/expense-categories/{created['id']}", headers=shop.headers).status_code == 204
    assert shop.client.get("/api/v1/expense-categories", headers=shop.headers).json() == []


def test_expense_category_status_and_list_filter(client, db) -> None:
    shop = _shop(client, db)
    rent = shop.expense_category("Rent")
    salary = shop.expense_category("Salary")

    off = shop.client.patch(f"/api/v1/expense-categories/{salary['id']}", json={"status": "inactive"}, headers=shop.headers)
    assert off.status_code == 200
    assert off.json()["status"] == "inactive"

    active = shop.client.get("/api/v1/expense-categories?status=active", headers=shop.headers).json()
    assert [c["name"] for c in active] == ["Rent"]

    inactive = shop.client.get("/api/v1/expense-categories?status=inactive", headers=shop.headers).json()
    assert [c["name"] for c in inactive] == ["Salary"]
    assert rent["id"] != salary["id"]


def test_expense_category_reorder(client, db) -> None:
    shop = _shop(client, db)
    first = shop.expense_category("A")
    second = shop.expense_category("B")
    third = shop.expense_category("C")

    reordered = shop.client.put(
        "/api/v1/expense-categories/reorder",
        json={"ids": [third["id"], first["id"], second["id"]]},
        headers=shop.headers,
    )
    assert reordered.status_code == 200
    assert [c["name"] for c in reordered.json()] == ["C", "A", "B"]
    assert [c["position"] for c in reordered.json()] == [1, 2, 3]

    missing = shop.client.put("/api/v1/expense-categories/reorder", json={"ids": [first["id"]]}, headers=shop.headers)
    assert missing.status_code == 422
    assert error_code(missing) == "invalid_order"

    duplicated = shop.client.put(
        "/api/v1/expense-categories/reorder", json={"ids": [first["id"], first["id"], second["id"]]}, headers=shop.headers
    )
    assert duplicated.status_code == 422
    assert error_code(duplicated) == "invalid_order"


def test_category_with_expenses_cannot_be_deleted(client, db) -> None:
    shop = _shop(client, db)
    category = shop.expense_category("Rent")
    shop.expense(category["id"])

    blocked = shop.client.delete(f"/api/v1/expense-categories/{category['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "category_has_expenses"


# ---------- Expenses ----------


def test_expense_create_read_update_delete(client, db) -> None:
    shop = _shop(client, db)
    category = shop.expense_category("Rent")

    created = shop.client.post(
        "/api/v1/expenses",
        json={"expense_category_id": category["id"], "title": "July rent", "amount": "12000.00", "expense_date": "2026-07-01", "note": "paid in cash"},
        headers=shop.headers,
    )
    assert created.status_code == 201
    body = created.json()
    assert body["category"]["name"] == "Rent"
    assert body["amount"] == "12000.00"
    assert body["expense_date"] == "2026-07-01"
    assert body["note"] == "paid in cash"

    fetched = shop.client.get(f"/api/v1/expenses/{body['id']}", headers=shop.headers)
    assert fetched.status_code == 200
    assert fetched.json()["title"] == "July rent"

    updated = shop.client.patch(f"/api/v1/expenses/{body['id']}", json={"amount": "13000.00", "title": "July rent + tax"}, headers=shop.headers)
    assert updated.status_code == 200
    assert updated.json()["amount"] == "13000.00"

    assert shop.client.delete(f"/api/v1/expenses/{body['id']}", headers=shop.headers).status_code == 204
    assert shop.client.get(f"/api/v1/expenses/{body['id']}", headers=shop.headers).status_code == 404


def test_inactive_category_blocks_new_expense(client, db) -> None:
    shop = _shop(client, db)
    category = shop.expense_category("Rent")
    shop.client.patch(f"/api/v1/expense-categories/{category['id']}", json={"status": "inactive"}, headers=shop.headers)

    response = shop.client.post(
        "/api/v1/expenses",
        json={"expense_category_id": category["id"], "title": "Rent", "amount": "100.00"},
        headers=shop.headers,
    )
    assert response.status_code == 422
    assert error_code(response) == "category_inactive"


def test_expense_validation(client, db) -> None:
    shop = _shop(client, db)
    category = shop.expense_category("Rent")

    zero = shop.client.post(
        "/api/v1/expenses",
        json={"expense_category_id": category["id"], "title": "Free", "amount": "0"},
        headers=shop.headers,
    )
    assert zero.status_code == 422
    assert error_code(zero) == "validation_error"

    blank = shop.client.post(
        "/api/v1/expenses",
        json={"expense_category_id": category["id"], "title": "   ", "amount": "10.00"},
        headers=shop.headers,
    )
    assert blank.status_code == 422

    unknown = shop.client.post(
        "/api/v1/expenses",
        json={"expense_category_id": 999999, "title": "Ghost", "amount": "10.00"},
        headers=shop.headers,
    )
    assert unknown.status_code == 422
    assert error_code(unknown) == "invalid_reference"


def test_expense_filters_by_date_and_category_with_total(client, db) -> None:
    shop = _shop(client, db)
    rent = shop.expense_category("Rent")
    utility = shop.expense_category("Utility")

    for title, amount, day in [("Jan rent", "100.00", "2026-01-05"), ("Feb rent", "200.00", "2026-02-05"), ("Power", "50.00", "2026-02-10")]:
        category = rent if "rent" in title else utility
        response = shop.client.post(
            "/api/v1/expenses",
            json={"expense_category_id": category["id"], "title": title, "amount": amount, "expense_date": day},
            headers=shop.headers,
        )
        assert response.status_code == 201, response.text

    by_date = shop.client.get("/api/v1/expenses?from=2026-02-01&to=2026-02-28", headers=shop.headers).json()
    assert by_date["meta"]["total"] == 2
    assert by_date["total_amount"] == "250.00"

    by_category = shop.client.get(f"/api/v1/expenses?category_id={rent['id']}", headers=shop.headers).json()
    assert by_category["meta"]["total"] == 2
    assert by_category["total_amount"] == "300.00"

    both = shop.client.get(f"/api/v1/expenses?category_id={utility['id']}&from=2026-02-01&to=2026-02-28", headers=shop.headers).json()
    assert both["total_amount"] == "50.00"


def test_expense_defaults_to_today(client, db) -> None:
    shop = _shop(client, db)
    category = shop.expense_category("Rent")
    created = shop.expense(category["id"], amount="10.00")
    assert created["expense_date"]  # defaults to today (Asia/Dhaka)


def test_other_tenants_expenses_are_invisible(client, db) -> None:
    shop_a = _shop(client, db)
    shop_b = _shop(client, db)
    category = shop_a.expense_category("Rent")
    created = shop_a.expense(category["id"])

    assert shop_b.client.get("/api/v1/expenses", headers=shop_b.headers).json()["meta"]["total"] == 0
    assert shop_b.client.get(f"/api/v1/expenses/{created['id']}", headers=shop_b.headers).status_code == 404
    assert shop_b.client.get("/api/v1/expense-categories", headers=shop_b.headers).json() == []

    foreign = shop_b.client.post(
        "/api/v1/expenses",
        json={"expense_category_id": category["id"], "title": "Steal", "amount": "5.00"},
        headers=shop_b.headers,
    )
    assert foreign.status_code == 422
    assert error_code(foreign) == "invalid_reference"
