"""Module 9 — Customers: Walk-in, unique phone, Total Sale / Paid / Due, due list."""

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


def test_registration_creates_walk_in_customer(client, db) -> None:
    shop = _shop(client, db)
    page = shop.client.get("/api/v1/customers", headers=shop.headers).json()
    assert page["meta"]["total"] == 1
    walk_in = page["items"][0]
    assert walk_in["name"] == "Walk-in Customer"
    assert walk_in["is_walk_in"] is True
    assert walk_in["total_sale"] == "0.00"
    assert walk_in["total_due"] == "0.00"

    delete = shop.client.delete(f"/api/v1/customers/{walk_in['id']}", headers=shop.headers)
    assert delete.status_code == 409
    assert error_code(delete) == "walk_in_customer"


def test_customer_create_update_search(client, db) -> None:
    shop = _shop(client, db)
    karim = shop.customer(name="Karim Ahmed", phone="01711111111")
    shop.customer(name="Sultana", phone="01722222222")

    duplicate_phone = shop.client.post("/api/v1/customers", json={"name": "Karim 2", "phone": "01711111111"}, headers=shop.headers)
    assert duplicate_phone.status_code == 409
    assert error_code(duplicate_phone) == "phone_taken"

    # Multiple customers without a phone are allowed
    assert shop.client.post("/api/v1/customers", json={"name": "No Phone 1"}, headers=shop.headers).status_code == 201
    assert shop.client.post("/api/v1/customers", json={"name": "No Phone 2", "phone": ""}, headers=shop.headers).status_code == 201

    updated = shop.client.patch(
        f"/api/v1/customers/{karim['id']}", json={"name": "Karim Hossain", "phone": "01733333333"}, headers=shop.headers
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Karim Hossain"
    assert updated.json()["phone"] == "01733333333"

    by_name = shop.client.get("/api/v1/customers?search=karim", headers=shop.headers).json()
    assert [c["name"] for c in by_name["items"]] == ["Karim Hossain"]
    by_phone = shop.client.get("/api/v1/customers?search=01722", headers=shop.headers).json()
    assert [c["name"] for c in by_phone["items"]] == ["Sultana"]

    # Walk-in comes first for everyone
    all_names = [c["name"] for c in shop.client.get("/api/v1/customers", headers=shop.headers).json()["items"]]
    assert all_names[0] == "Walk-in Customer"


def test_customer_phone_validation_and_delete(client, db) -> None:
    shop = _shop(client, db)
    bad_phone = shop.client.post("/api/v1/customers", json={"name": "Bad", "phone": "abc"}, headers=shop.headers)
    assert bad_phone.status_code == 422
    assert error_code(bad_phone) == "validation_error"

    customer = shop.customer()
    assert shop.client.delete(f"/api/v1/customers/{customer['id']}", headers=shop.headers).status_code == 204
    assert shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).status_code == 404


def test_customer_totals_follow_invoice_payment_and_return(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    customer = shop.customer()

    invoice = shop.completed_invoice(stock["product"]["id"], quantity="2", customer_id=customer["id"])
    assert invoice["grand_total"] == "2000.00"
    assert invoice["due_amount"] == "2000.00"

    after_sale = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert after_sale["total_sale"] == "2000.00"
    assert after_sale["total_paid"] == "0.00"
    assert after_sale["total_due"] == "2000.00"

    payment = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": shop.default_method_id(), "amount": "500.00"},
        headers=shop.headers,
    )
    assert payment.status_code == 201, payment.text

    after_payment = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert after_payment["total_paid"] == "500.00"
    assert after_payment["total_due"] == "1500.00"

    # 1 return (Restock): deducted from Due
    item_id = invoice["lines"][0]["id"]
    returned = shop.client.post(
        "/api/v1/returns",
        json={"invoice_id": invoice["id"], "items": [{"invoice_item_id": item_id, "quantity": "1", "return_type": "restock"}]},
        headers=shop.headers,
    )
    assert returned.status_code == 201, returned.text
    after_return = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert after_return["total_sale"] == "1000.00"
    assert after_return["total_paid"] == "500.00"
    assert after_return["total_due"] == "500.00"


def test_due_list_orders_by_amount(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock(quantity="100")
    small = shop.customer(name="Small Due")
    big = shop.customer(name="Big Due")
    shop.completed_invoice(stock["product"]["id"], quantity="1", customer_id=small["id"])
    shop.completed_invoice(stock["product"]["id"], quantity="5", customer_id=big["id"])
    shop.completed_invoice(stock["product"]["id"], quantity="2")  # Walk-in

    due = shop.client.get("/api/v1/customers/due", headers=shop.headers).json()
    assert [c["name"] for c in due["items"]] == ["Big Due", "Walk-in Customer", "Small Due"]
    assert due["items"][0]["total_due"] == "5000.00"


def test_customer_invoices_and_payments_history(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock(quantity="100")
    customer = shop.customer()

    first = shop.completed_invoice(stock["product"]["id"], quantity="1", customer_id=customer["id"])
    second = shop.completed_invoice(stock["product"]["id"], quantity="1", customer_id=customer["id"])
    method = shop.default_method_id()
    shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": first["id"], "payment_method_id": method, "amount": "250.00", "note": "cash part"},
        headers=shop.headers,
    )

    invoices = shop.client.get(f"/api/v1/customers/{customer['id']}/invoices", headers=shop.headers).json()
    assert invoices["meta"]["total"] == 2
    assert {row["id"] for row in invoices["items"]} == {first["id"], second["id"]}
    assert all(row["grand_total"] == "1000.00" for row in invoices["items"])

    payments = shop.client.get(f"/api/v1/customers/{customer['id']}/payments", headers=shop.headers).json()
    assert payments["meta"]["total"] == 1
    assert payments["items"][0]["invoice_no"] == first["invoice_no"]
    assert payments["items"][0]["amount"] == "250.00"
    assert payments["items"][0]["payment_method"] == "Cash"
    assert payments["items"][0]["note"] == "cash part"


def test_customer_with_invoices_cannot_be_deleted(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    customer = shop.customer()
    shop.invoice(stock["product"]["id"], customer_id=customer["id"])

    blocked = shop.client.delete(f"/api/v1/customers/{customer['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "customer_has_invoices"


def test_other_tenants_customers_are_invisible(client, db) -> None:
    first = _shop(client, db)
    second = Shop.new(client)
    foreign = second.customer(name="Foreign Customer")

    assert first.client.get(f"/api/v1/customers/{foreign['id']}", headers=first.headers).status_code == 404
    assert first.client.delete(f"/api/v1/customers/{foreign['id']}", headers=first.headers).status_code == 404
    assert first.client.get(f"/api/v1/customers/{foreign['id']}/invoices", headers=first.headers).status_code == 404
