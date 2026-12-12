"""Module 10 — Sales invoices: math, Draft → Completed, FIFO, PDF.

Math (feature planning):
    line_gross  = quantity × unit_price
    line_total  = line_gross − line_discount
    sub_total   = Σ line_total
    taxable     = sub_total − invoice_discount
    vat         = taxable × vat% ÷ 100
    grand_total = taxable + vat
"""

from __future__ import annotations

from decimal import Decimal

from tests.helpers import Shop, error_code


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


def _set_vat(shop: Shop, rate: str) -> None:
    shop.client.put(
        "/api/v1/business-settings",
        json={"business_name": "Store", "vat_percentage": rate, "lowest_quantity": "0", "currency_code": "BDT", "invoice_type": "standard"},
        headers=shop.headers,
    )


def test_preview_calculates_without_saving(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "15")
    stock = shop.shop_with_stock(price="100.00")
    response = shop.client.post(
        "/api/v1/invoices/preview",
        json={"lines": [{"product_id": stock["product"]["id"], "quantity": "3", "line_discount_amount": "20.00"}], "invoice_discount_amount": "10.00"},
        headers=shop.headers,
    )
    assert response.status_code == 200, response.text
    totals = response.json()
    assert totals["lines"][0]["unit_price"] == "100.00"  # defaults to the product's Sales Price
    assert totals["lines"][0]["line_gross"] == "300.00"
    assert totals["lines"][0]["line_total"] == "280.00"
    assert totals["sub_total"] == "280.00"
    assert totals["invoice_discount_amount"] == "10.00"
    assert totals["taxable_amount"] == "270.00"
    assert totals["vat_rate"] == "15.00"
    assert totals["vat_amount"] == "40.50"
    assert totals["grand_total"] == "310.50"
    # Nothing was saved
    assert shop.client.get("/api/v1/invoices", headers=shop.headers).json()["meta"]["total"] == 0


def test_preview_discount_and_price_validation(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock(price="100.00")
    product_id = stock["product"]["id"]

    line_discount = shop.client.post(
        "/api/v1/invoices/preview",
        json={"lines": [{"product_id": product_id, "quantity": "1", "line_discount_amount": "150"}]},
        headers=shop.headers,
    )
    assert line_discount.status_code == 422
    assert error_code(line_discount) == "discount_too_large"

    invoice_discount = shop.client.post(
        "/api/v1/invoices/preview",
        json={"lines": [{"product_id": product_id, "quantity": "1"}], "invoice_discount_amount": "101"},
        headers=shop.headers,
    )
    assert invoice_discount.status_code == 422
    assert error_code(invoice_discount) == "discount_too_large"

    zero_qty = shop.client.post(
        "/api/v1/invoices/preview", json={"lines": [{"product_id": product_id, "quantity": "0"}]}, headers=shop.headers
    )
    assert zero_qty.status_code == 422
    assert error_code(zero_qty) == "validation_error"

    empty = shop.client.post("/api/v1/invoices/preview", json={"lines": []}, headers=shop.headers)
    assert empty.status_code == 422

    unknown = shop.client.post(
        "/api/v1/invoices/preview", json={"lines": [{"product_id": 999999, "quantity": "1"}]}, headers=shop.headers
    )
    assert unknown.status_code == 422
    assert error_code(unknown) == "invalid_reference"


def test_draft_invoice_create_update_delete(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "5")
    stock = shop.shop_with_stock(price="100.00")
    customer = shop.customer()
    product_id = stock["product"]["id"]

    created = shop.invoice(product_id, quantity="2", customer_id=customer["id"])
    assert created["invoice_no"] == "INV-0001"
    assert created["status"] == "draft"
    assert created["payment_status"] == "unpaid"
    assert created["grand_total"] == "210.00"
    assert created["due_amount"] == "210.00"
    assert created["vat_rate"] == "5.00"
    assert created["customer"]["name"] == "Karim Ahmed"
    assert created["lines"][0]["cost_of_goods"] is None  # Drafts have no COGS
    assert created["completed_at"] is None
    assert created["payments"] == []

    updated = shop.client.patch(
        f"/api/v1/invoices/{created['id']}",
        json={"lines": [{"product_id": product_id, "quantity": "4"}], "customer_id": customer["id"], "note": "urgent"},
        headers=shop.headers,
    )
    assert updated.status_code == 200
    assert updated.json()["grand_total"] == "420.00"
    assert updated.json()["note"] == "urgent"
    assert len(updated.json()["lines"]) == 1
    assert updated.json()["lines"][0]["quantity"] == "4.000"

    second = shop.invoice(product_id)
    assert shop.client.delete(f"/api/v1/invoices/{second['id']}", headers=shop.headers).status_code == 204
    assert shop.client.get(f"/api/v1/invoices/{second['id']}", headers=shop.headers).status_code == 404


def test_invoice_without_customer_uses_walk_in(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    invoice = shop.invoice(stock["product"]["id"])
    assert invoice["customer"]["name"] == "Walk-in Customer"

    unknown = shop.client.post(
        "/api/v1/invoices",
        json={"lines": [{"product_id": stock["product"]["id"], "quantity": "1"}], "customer_id": 999999},
        headers=shop.headers,
    )
    assert unknown.status_code == 422
    assert error_code(unknown) == "invalid_reference"


def test_inactive_product_cannot_be_sold(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    product_id = stock["product"]["id"]
    shop.client.patch(f"/api/v1/products/{product_id}/status", json={"status": "inactive"}, headers=shop.headers)

    response = shop.client.post(
        "/api/v1/invoices", json={"lines": [{"product_id": product_id, "quantity": "1"}]}, headers=shop.headers
    )
    assert response.status_code == 422
    assert error_code(response) == "product_inactive"


def test_complete_allocates_fifo_and_sets_cogs(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    category = shop.category()
    product = shop.product(category["id"], price="100.00")
    product_id = product["id"]
    # Older layer first: 6 → 600, 10 → 800
    shop.stock(product_id, quantity="6", cost="600.00", stock_date="2026-01-01")
    shop.stock(product_id, quantity="10", cost="800.00", stock_date="2026-02-01")

    invoice = shop.completed_invoice(product_id, quantity="8")
    assert invoice["status"] == "completed"
    assert invoice["completed_at"] is not None
    # 6 × 600 + 2 × 800 = 5200
    assert invoice["cost_of_goods"] == "5200.00"
    assert Decimal(invoice["lines"][0]["cost_of_goods"]) == Decimal("5200.00")
    assert invoice["grand_total"] == "800.00"
    assert invoice["due_amount"] == "800.00"

    # Stock decreased; the older layer was fully sold
    assert shop.client.get(f"/api/v1/products/{product_id}", headers=shop.headers).json()["stock"] == "8.000"
    layers = shop.client.get(f"/api/v1/stock/layers?product_id={product_id}", headers=shop.headers).json()["items"]
    by_date = {layer["stock_date"]: layer for layer in layers}
    assert by_date["2026-01-01"]["remaining_quantity"] == "0.000"
    assert by_date["2026-01-01"]["is_locked"] is True
    assert by_date["2026-02-01"]["remaining_quantity"] == "8.000"


def test_insufficient_stock_rolls_back_everything(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock(quantity="5")
    invoice = shop.invoice(stock["product"]["id"], quantity="6")

    response = shop.client.post(f"/api/v1/invoices/{invoice['id']}/complete", headers=shop.headers)
    assert response.status_code == 409
    assert error_code(response) == "insufficient_stock"
    assert response.json()["error"]["details"]["available"] == "5.000"

    assert shop.client.get(f"/api/v1/invoices/{invoice['id']}", headers=shop.headers).json()["status"] == "draft"
    assert shop.client.get(f"/api/v1/products/{stock['product']['id']}", headers=shop.headers).json()["stock"] == "5.000"


def test_completed_invoice_is_locked(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock(quantity="5")
    invoice = shop.completed_invoice(stock["product"]["id"], quantity="1")

    edit = shop.client.patch(
        f"/api/v1/invoices/{invoice['id']}", json={"lines": [{"product_id": stock["product"]["id"], "quantity": "2"}]}, headers=shop.headers
    )
    assert edit.status_code == 409
    assert error_code(edit) == "invoice_not_draft"

    delete = shop.client.delete(f"/api/v1/invoices/{invoice['id']}", headers=shop.headers)
    assert delete.status_code == 409

    again = shop.client.post(f"/api/v1/invoices/{invoice['id']}/complete", headers=shop.headers)
    assert again.status_code == 409
    assert error_code(again) == "invoice_not_draft"


def test_vat_rate_is_copied_at_creation(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "10")
    stock = shop.shop_with_stock(price="100.00")
    invoice = shop.invoice(stock["product"]["id"], quantity="1")
    assert invoice["vat_rate"] == "10.00"
    assert invoice["grand_total"] == "110.00"

    _set_vat(shop, "20")
    still = shop.client.get(f"/api/v1/invoices/{invoice['id']}", headers=shop.headers).json()
    assert still["vat_rate"] == "10.00"
    assert still["grand_total"] == "110.00"

    new_one = shop.invoice(stock["product"]["id"], quantity="1")
    assert new_one["vat_rate"] == "20.00"


def test_invoice_list_filters_and_pagination(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock(quantity="100")
    customer = shop.customer()
    product_id = stock["product"]["id"]

    first = shop.completed_invoice(product_id, quantity="1", customer_id=customer["id"])
    second = shop.completed_invoice(product_id, quantity="2", customer_id=customer["id"])
    draft = shop.invoice(product_id, quantity="3")

    all_invoices = shop.client.get("/api/v1/invoices", headers=shop.headers).json()
    assert all_invoices["meta"]["total"] == 3
    assert all_invoices["items"][0]["id"] == draft["id"]  # newest first

    drafts = shop.client.get("/api/v1/invoices?status=draft", headers=shop.headers).json()
    assert [row["id"] for row in drafts["items"]] == [draft["id"]]

    completed = shop.client.get("/api/v1/invoices?status=completed", headers=shop.headers).json()
    assert {row["id"] for row in completed["items"]} == {first["id"], second["id"]}

    unpaid = shop.client.get("/api/v1/invoices?payment_status=unpaid", headers=shop.headers).json()
    assert unpaid["meta"]["total"] == 2  # a Draft's payment status stays "unpaid"

    by_customer = shop.client.get(f"/api/v1/invoices?customer_id={customer['id']}", headers=shop.headers).json()
    assert by_customer["meta"]["total"] == 2

    by_search = shop.client.get(f"/api/v1/invoices?search={second['invoice_no']}", headers=shop.headers).json()
    assert [row["invoice_no"] for row in by_search["items"]] == [second["invoice_no"]]

    by_customer_name = shop.client.get("/api/v1/invoices?search=karim", headers=shop.headers).json()
    assert by_customer_name["meta"]["total"] == 2

    paged = shop.client.get("/api/v1/invoices?per_page=2&page=2", headers=shop.headers).json()
    assert len(paged["items"]) == 1
    assert paged["meta"]["last_page"] == 2


def test_invoice_pdf_standard_and_thermal(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    invoice = shop.completed_invoice(stock["product"]["id"])

    for layout in (None, "standard", "thermal"):
        query = f"?layout={layout}" if layout else ""
        response = shop.client.get(f"/api/v1/invoices/{invoice['id']}/pdf{query}", headers=shop.headers)
        assert response.status_code == 200, response.text
        assert response.headers["content-type"] == "application/pdf"
        assert response.content.startswith(b"%PDF")
        assert f'filename="{invoice["invoice_no"]}.pdf"' in response.headers["content-disposition"]

    bad = shop.client.get(f"/api/v1/invoices/{invoice['id']}/pdf?layout=a4", headers=shop.headers)
    assert bad.status_code == 422


def test_invoices_list_is_open_to_returns_menu(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    shop.completed_invoice(stock["product"]["id"])
    salesman = shop.new_user(role="salesman")
    headers = {"Authorization": f"Bearer {shop.token_for(salesman['email'])}"}

    assert shop.client.get("/api/v1/invoices", headers=headers).status_code == 200
    # But viewing reports requires the Reports menu
    denied = shop.client.get("/api/v1/reports/sales", headers=headers)
    assert denied.status_code == 403


def test_other_tenant_invoice_is_not_found(client, db) -> None:
    first = _shop(client, db)
    second = Shop.new(client)
    second_stock = second.shop_with_stock()
    foreign = second.invoice(second_stock["product"]["id"])

    for response in (
        first.client.get(f"/api/v1/invoices/{foreign['id']}", headers=first.headers),
        first.client.post(f"/api/v1/invoices/{foreign['id']}/complete", headers=first.headers),
        first.client.delete(f"/api/v1/invoices/{foreign['id']}", headers=first.headers),
    ):
        assert response.status_code == 404
        assert error_code(response) == "not_found"
