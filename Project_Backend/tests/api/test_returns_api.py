"""Module 12 — Sales returns and wastage.

Rules (sprint 11):
- Only on Completed / Returned invoices; returnable = sold − previously returned
- Restock → back into the original FIFO layer (remaining increases)
- Wastage → not restocked; loss = allocated unit_cost × quantity
- Return value first reduces Due; any excess becomes a Refund (refund_method required)
- If everything is returned the invoice becomes "returned"; stock, invoice and customer all reconcile
"""

from __future__ import annotations

from tests.helpers import Shop, error_code


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


def _set_vat(shop: Shop, rate: str) -> None:
    shop.client.put(
        "/api/v1/business-settings",
        json={"business_name": "Store", "vat_percentage": rate, "lowest_quantity": "0", "currency_code": "BDT", "invoice_type": "standard"},
        headers=shop.headers,
    )


def _sale(shop: Shop, *, quantity: str = "4", cost: str = "600.00", price: str = "1000.00") -> dict:
    """One Completed invoice (VAT 0) — the basis for return tests."""
    _set_vat(shop, "0")
    stock = shop.shop_with_stock(quantity="10", cost=cost, price=price)
    customer = shop.customer()
    invoice = shop.completed_invoice(stock["product"]["id"], quantity=quantity, customer_id=customer["id"])
    return {"category": stock["category"], "product": stock["product"], "customer": customer, "invoice": invoice}


def _item_id(invoice: dict) -> int:
    return invoice["lines"][0]["id"]


def _current_stock(shop: Shop, product_id: int) -> str:
    page = shop.client.get(f"/api/v1/stock?search=", headers=shop.headers).json()
    for item in page["items"]:
        if item["product_id"] == product_id:
            return item["stock"]
    return "0.000"


# ---------- Returnable items ----------


def test_returnable_items_show_what_is_left(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]

    response = shop.client.get(f"/api/v1/invoices/{invoice['id']}/returnable-items", headers=shop.headers)
    assert response.status_code == 200
    body = response.json()
    assert body["invoice_no"] == invoice["invoice_no"]
    assert body["status"] == "completed"
    assert body["due_amount"] == "4000.00"
    line = body["items"][0]
    assert line["sold_quantity"] == "4.000"
    assert line["returned_quantity"] == "0.000"
    assert line["returnable_quantity"] == "4.000"
    assert line["unit_return_value"] == "1000.00"
    assert line["product_code"] == sale["product"]["code"]

    draft = shop.invoice(sale["product"]["id"])
    draft_items = shop.client.get(f"/api/v1/invoices/{draft['id']}/returnable-items", headers=shop.headers)
    assert draft_items.status_code == 200
    assert draft_items.json()["status"] == "draft"
    # Lines can also be fetched for drafts; the real block happens at returns create (invoice_not_returnable)


def test_returnable_items_follow_previous_returns(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    item_id = _item_id(invoice)

    created = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": item_id, "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert created.status_code == 201

    again = shop.client.get(f"/api/v1/invoices/{invoice['id']}/returnable-items", headers=shop.headers).json()
    assert again["items"][0]["returned_quantity"] == "1.000"
    assert again["items"][0]["returnable_quantity"] == "3.000"


# ---------- Preview ----------


def test_return_preview_does_not_save_anything(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    item_id = _item_id(invoice)

    response = shop.client.post(
        "/api/v1/returns/preview",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": item_id, "quantity": "2", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["lines"][0]["return_value"] == "2000.00"
    assert body["return_value"] == "2000.00"
    assert body["due_adjusted_amount"] == "2000.00"
    assert body["refund_amount"] == "0.00"
    assert body["invoice_fully_returned"] is False

    # Nothing was saved
    assert shop.client.get("/api/v1/returns", headers=shop.headers).json()["meta"]["total"] == 0
    assert _current_stock(shop, sale["product"]["id"]) == "6.000"


def test_preview_and_create_agree_on_the_money(client, db) -> None:
    """The frontend shows a preview; creating the return produces the exact same numbers."""
    shop = _shop(client, db)
    _set_vat(shop, "5")
    stock = shop.shop_with_stock(quantity="10", cost="600.00", price="1000.00")
    customer = shop.customer()
    invoice = shop.completed_invoice(stock["product"]["id"], quantity="3", customer_id=customer["id"])
    item_id = _item_id(invoice)

    payload = {"invoice_id": invoice["id"], "items": [{"invoice_item_id": item_id, "quantity": "2", "return_type": "restock"}]}
    preview = shop.client.post("/api/v1/returns/preview", json=payload, headers=shop.headers).json()
    created = shop.client.post("/api/v1/returns", json=payload, headers=shop.headers)
    assert created.status_code == 201
    body = created.json()
    assert body["return_value"] == preview["return_value"]
    assert body["due_adjusted_amount"] == preview["due_adjusted_amount"]
    assert body["refund_amount"] == preview["refund_amount"]
    # 3 × 1000 = 3000 + 5% VAT = 3150; two-thirds returned = 2100
    assert body["return_value"] == "2100.00"


# ---------- Restock / Wastage ----------


def test_restock_puts_stock_back_into_the_fifo_layer(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    product_id = sale["product"]["id"]
    assert _current_stock(shop, product_id) == "6.000"

    created = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "3", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert created.status_code == 201
    body = created.json()
    assert body["return_no"].startswith("RET-")
    assert body["items"][0]["return_type"] == "restock"
    assert body["items"][0]["loss_amount"] == "0.00"
    assert _current_stock(shop, product_id) == "9.000"

    layers = shop.client.get(f"/api/v1/stock/layers?product_id={product_id}", headers=shop.headers).json()
    layer = layers["items"][0]
    assert layer["remaining_quantity"] == "9.000"
    assert layer["sold_quantity"] == "1.000"


def test_wastage_does_not_restock_and_counts_the_fifo_loss(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4", cost="600.00")
    invoice = sale["invoice"]
    product_id = sale["product"]["id"]

    created = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "2", "return_type": "wastage"}]},
        headers=shop.headers,
    )
    assert created.status_code == 201
    body = created.json()
    assert body["items"][0]["return_type"] == "wastage"
    # loss = 2 × 600 (return value is 2000, but the loss is at purchase cost)
    assert body["items"][0]["loss_amount"] == "1200.00"
    assert body["return_value"] == "2000.00"
    # Not returned to stock
    assert _current_stock(shop, product_id) == "6.000"


def test_restock_and_wastage_together(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    product_id = sale["product"]["id"]

    created = shop.client.post(
        "/api/v1/returns",
        json={
            "invoice_id": invoice["id"],
            "items": [
                {"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "restock"},
                {"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "wastage"},
            ],
        },
        headers=shop.headers,
    )
    # The same line cannot appear twice
    assert created.status_code == 422
    assert error_code(created) == "duplicate_line"

    created = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "2", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert created.status_code == 201

    second = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "wastage"}]},
        headers=shop.headers,
    )
    assert second.status_code == 201
    # Start 10 − 4 sold = 6; +2 restock = 8; wastage does not return to stock → 8
    assert _current_stock(shop, product_id) == "8.000"


# ---------- Money: Due → Refund ----------


def test_paid_invoice_returns_become_a_refund(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    method_id = shop.default_method_id()

    paid = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "4000.00"}, headers=shop.headers
    )
    assert paid.status_code == 201
    assert paid.json()["invoice"]["payment_status"] == "paid"

    # Full return without refund_method → 422
    no_method = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "4", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert no_method.status_code == 422
    assert error_code(no_method) == "refund_method_required"

    with_refund = shop.client.post(
        "/api/v1/returns",
        json={
            "invoice_id": invoice["id"],
            "items": [{"invoice_item_id": _item_id(invoice), "quantity": "4", "return_type": "restock"}],
            "refund_method_id": method_id,
        },
        headers=shop.headers,
    )
    assert with_refund.status_code == 201
    body = with_refund.json()
    assert body["return_value"] == "4000.00"
    assert body["due_adjusted_amount"] == "0.00"
    assert body["refund_amount"] == "4000.00"
    assert body["refund_method"]["id"] == method_id
    assert body["invoice"]["status"] == "returned"
    assert body["invoice"]["payment_status"] == "settled"


def test_partial_return_adjusts_the_due_first(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    customer = sale["customer"]

    created = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert created.status_code == 201
    assert created.json()["due_adjusted_amount"] == "1000.00"
    assert created.json()["refund_amount"] == "0.00"

    detail = shop.client.get(f"/api/v1/invoices/{invoice['id']}", headers=shop.headers).json()
    assert detail["return_amount"] == "1000.00"
    assert detail["due_amount"] == "3000.00"
    assert detail["status"] == "completed"

    after = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert after["total_sale"] == "3000.00"
    assert after["total_due"] == "3000.00"


def test_returned_invoice_can_still_take_payment(client, db) -> None:
    """If a balance remains after the return, payment can still be taken (Returned invoices are payable too)."""
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]
    method_id = shop.default_method_id()

    shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    paid = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "3000.00"}, headers=shop.headers
    )
    assert paid.status_code == 201
    assert paid.json()["invoice"]["payment_status"] == "settled"


# ---------- Rule violations ----------


def test_cannot_return_more_than_sold(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, quantity="4")
    invoice = sale["invoice"]

    too_much = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "5", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert too_much.status_code == 422
    assert error_code(too_much) == "quantity_exceeds_returnable"


def test_return_does_not_allow_draft_or_foreign_invoice(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    draft = shop.invoice(stock["product"]["id"])

    response = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": draft["id"], "items": [{"invoice_item_id": 1, "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert response.status_code == 409
    assert error_code(response) == "invoice_not_returnable"

    other = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": 999999, "items": [{"invoice_item_id": 1, "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert other.status_code == 422
    assert error_code(other) == "invalid_reference"


def test_return_line_must_belong_to_the_invoice(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop)
    invoice = sale["invoice"]

    response = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": 999999, "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert response.status_code == 422
    assert error_code(response) == "invalid_reference"


# ---------- List & wastage ----------


def test_return_list_and_detail(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop)
    invoice = sale["invoice"]

    created = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "wastage"}], "note": "broken"},
        headers=shop.headers,
    ).json()

    page = shop.client.get(f"/api/v1/returns?customer_id={sale['customer']['id']}", headers=shop.headers).json()
    assert page["meta"]["total"] == 1
    assert page["items"][0]["return_no"] == created["return_no"]

    by_invoice = shop.client.get(f"/api/v1/returns?invoice_id={invoice['id']}", headers=shop.headers).json()
    assert by_invoice["meta"]["total"] == 1

    detail = shop.client.get(f"/api/v1/returns/{created['id']}", headers=shop.headers)
    assert detail.status_code == 200
    assert detail.json()["note"] == "broken"
    assert detail.json()["items"][0]["product_name"] == sale["product"]["name"]


def test_wastage_list_reports_losses(client, db) -> None:
    shop = _shop(client, db)
    sale = _sale(shop, cost="600.00")
    invoice = sale["invoice"]

    shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "2", "return_type": "wastage"}]},
        headers=shop.headers,
    )

    response = shop.client.get("/api/v1/wastage", headers=shop.headers)
    assert response.status_code == 200
    body = response.json()
    assert len(body["items"]) == 1
    assert body["items"][0]["quantity"] == "2.000"
    assert body["items"][0]["loss_amount"] == "1200.00"
    assert body["total_loss"] == "1200.00"

    by_product = shop.client.get(f"/api/v1/wastage?product_id={sale['product']['id']}", headers=shop.headers).json()
    assert by_product["total_loss"] == "1200.00"
    none = shop.client.get("/api/v1/wastage?product_id=999999", headers=shop.headers).json()
    assert none["total_loss"] == "0.00"


def test_other_tenants_returns_are_invisible(client, db) -> None:
    shop_a = _shop(client, db)
    shop_b = _shop(client, db)
    sale = _sale(shop_a)
    invoice = sale["invoice"]
    created = shop_a.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": _item_id(invoice), "quantity": "1", "return_type": "restock"}]},
        headers=shop_a.headers,
    ).json()

    assert shop_b.client.get("/api/v1/returns", headers=shop_b.headers).json()["meta"]["total"] == 0
    assert shop_b.client.get(f"/api/v1/returns/{created['id']}", headers=shop_b.headers).status_code == 404
    assert shop_b.client.get("/api/v1/wastage", headers=shop_b.headers).json()["items"] == []
