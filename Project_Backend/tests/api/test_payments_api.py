"""Module 11 — Customer payments and payment methods.

Rules (sprint 10):
- Payment methods: case-insensitively unique name, delete returns 409 when in use, only Admin can write
- Payments: only on Completed / Returned invoices; same customer; not above Due; no inactive methods
- After creating / updating / deleting a payment, the invoice's paid / due / payment_status and the customer's totals are recalculated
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


def _invoice_state(shop: Shop, invoice_id: int) -> dict:
    return shop.client.get(f"/api/v1/invoices/{invoice_id}", headers=shop.headers).json()


# ---------- Payment methods ----------


def test_registration_creates_default_payment_methods(client, db) -> None:
    shop = _shop(client, db)
    methods = shop.client.get("/api/v1/payment-methods", headers=shop.headers).json()
    names = [m["name"] for m in methods]
    assert names[:3] == ["Cash", "bKash", "Card"]
    assert all(m["status"] == "active" for m in methods)


def test_payment_method_crud_and_case_insensitive_unique(client, db) -> None:
    shop = _shop(client, db)
    created = shop.payment_method("Nagad")
    assert created["status"] == "active"

    duplicate = shop.client.post("/api/v1/payment-methods", json={"name": "nagad"}, headers=shop.headers)
    assert duplicate.status_code == 409
    assert error_code(duplicate) == "name_taken"

    renamed = shop.client.patch(f"/api/v1/payment-methods/{created['id']}", json={"name": "Nagad Pay"}, headers=shop.headers)
    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Nagad Pay"

    off = shop.client.patch(f"/api/v1/payment-methods/{created['id']}", json={"status": "inactive"}, headers=shop.headers)
    assert off.status_code == 200
    assert off.json()["status"] == "inactive"

    active_only = shop.client.get("/api/v1/payment-methods?status=active", headers=shop.headers).json()
    assert created["id"] not in [m["id"] for m in active_only]

    assert shop.client.delete(f"/api/v1/payment-methods/{created['id']}", headers=shop.headers).status_code == 204


def test_payment_methods_are_admin_only_for_writes(client, db) -> None:
    shop = _shop(client, db)
    salesman = shop.new_user(role="salesman")
    sales_headers = shop.client.post("/api/v1/auth/login", json={"email": salesman["email"], "password": "Passw0rd!23"}).json()
    headers = {"Authorization": f"Bearer {sales_headers['access_token']}"}

    # Readable (Auth)
    assert shop.client.get("/api/v1/payment-methods", headers=headers).status_code == 200
    forbidden = shop.client.post("/api/v1/payment-methods", json={"name": "Rocket"}, headers=headers)
    assert forbidden.status_code == 403
    assert error_code(forbidden) == "admin_only"


def test_used_payment_method_cannot_be_deleted(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    method = shop.payment_method("Rocket")
    invoice = shop.completed_invoice(stock["product"]["id"])

    created = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method["id"], "amount": "100.00"},
        headers=shop.headers,
    )
    assert created.status_code == 201

    blocked = shop.client.delete(f"/api/v1/payment-methods/{method['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "method_in_use"


# ---------- Payments ----------


def test_payment_moves_invoice_from_unpaid_to_partial_to_paid(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    customer = shop.customer()
    invoice = shop.completed_invoice(stock["product"]["id"], quantity="1", customer_id=customer["id"])
    assert invoice["grand_total"] == "1000.00"
    method_id = shop.default_method_id()

    partial = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "400.00"},
        headers=shop.headers,
    )
    assert partial.status_code == 201
    body = partial.json()
    assert body["amount"] == "400.00"
    assert body["invoice"]["paid_amount"] == "400.00"
    assert body["invoice"]["due_amount"] == "600.00"
    assert body["invoice"]["payment_status"] == "partial"

    rest = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "600.00"},
        headers=shop.headers,
    )
    assert rest.status_code == 201
    assert rest.json()["invoice"]["payment_status"] == "paid"
    assert rest.json()["invoice"]["due_amount"] == "0.00"

    detail = _invoice_state(shop, invoice["id"])
    assert detail["paid_amount"] == "1000.00"
    assert detail["due_amount"] == "0.00"
    assert len(detail["payments"]) == 2

    customer_after = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert customer_after["total_paid"] == "1000.00"
    assert customer_after["total_due"] == "0.00"


def test_payment_cannot_exceed_due(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    invoice = shop.completed_invoice(stock["product"]["id"])
    method_id = shop.default_method_id()

    too_much = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "1000.01"},
        headers=shop.headers,
    )
    assert too_much.status_code == 422
    assert error_code(too_much) == "amount_exceeds_due"

    # Exactly at the limit works
    exact = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "1000.00"},
        headers=shop.headers,
    )
    assert exact.status_code == 201


def test_two_payments_cannot_beat_the_due_together(client, db) -> None:
    """Even two payments taken back-to-back cannot exceed the total Due."""
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    invoice = shop.completed_invoice(stock["product"]["id"])
    method_id = shop.default_method_id()

    first = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "700.00"}, headers=shop.headers
    )
    assert first.status_code == 201

    second = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "400.00"}, headers=shop.headers
    )
    assert second.status_code == 422
    assert error_code(second) == "amount_exceeds_due"


def test_draft_invoice_rejects_payment(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    invoice = shop.invoice(stock["product"]["id"])  # Draft
    method_id = shop.default_method_id()

    response = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "10.00"}, headers=shop.headers
    )
    assert response.status_code == 409
    assert error_code(response) == "invoice_not_payable"


def test_payment_needs_the_invoices_customer(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    karim = shop.customer(name="Karim")
    sultana = shop.customer(name="Sultana")
    invoice = shop.completed_invoice(stock["product"]["id"], customer_id=karim["id"])
    method_id = shop.default_method_id()

    wrong = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "10.00", "customer_id": sultana["id"]},
        headers=shop.headers,
    )
    assert wrong.status_code == 422
    assert error_code(wrong) == "customer_mismatch"

    right = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "10.00", "customer_id": karim["id"]},
        headers=shop.headers,
    )
    assert right.status_code == 201
    assert right.json()["customer"]["id"] == karim["id"]


def test_inactive_payment_method_is_rejected(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    invoice = shop.completed_invoice(stock["product"]["id"])
    method = shop.payment_method("Rocket")
    shop.client.patch(f"/api/v1/payment-methods/{method['id']}", json={"status": "inactive"}, headers=shop.headers)

    response = shop.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": method["id"], "amount": "10.00"},
        headers=shop.headers,
    )
    assert response.status_code == 422
    assert error_code(response) == "method_inactive"


def test_payment_update_recalculates_everything(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    customer = shop.customer()
    invoice = shop.completed_invoice(stock["product"]["id"], customer_id=customer["id"])
    method_id = shop.default_method_id()

    payment = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "300.00"}, headers=shop.headers
    ).json()

    raised = shop.client.patch(f"/api/v1/payments/{payment['id']}", json={"amount": "800.00"}, headers=shop.headers)
    assert raised.status_code == 200
    assert raised.json()["invoice"]["paid_amount"] == "800.00"
    assert raised.json()["invoice"]["due_amount"] == "200.00"

    over = shop.client.patch(f"/api/v1/payments/{payment['id']}", json={"amount": "1001.00"}, headers=shop.headers)
    assert over.status_code == 422
    assert error_code(over) == "amount_exceeds_due"

    customer_after = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert customer_after["total_paid"] == "800.00"
    assert customer_after["total_due"] == "200.00"


def test_payment_delete_restores_the_invoice_state(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    customer = shop.customer()
    invoice = shop.completed_invoice(stock["product"]["id"], customer_id=customer["id"])
    method_id = shop.default_method_id()

    payment = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "1000.00"}, headers=shop.headers
    ).json()
    assert payment["invoice"]["payment_status"] == "paid"

    assert shop.client.delete(f"/api/v1/payments/{payment['id']}", headers=shop.headers).status_code == 204
    detail = _invoice_state(shop, invoice["id"])
    assert detail["paid_amount"] == "0.00"
    assert detail["due_amount"] == "1000.00"
    assert detail["payment_status"] == "unpaid"

    customer_after = shop.client.get(f"/api/v1/customers/{customer['id']}", headers=shop.headers).json()
    assert customer_after["total_paid"] == "0.00"
    assert customer_after["total_due"] == "1000.00"


def test_payment_list_filters_and_detail(client, db) -> None:
    shop = _shop(client, db)
    _set_vat(shop, "0")
    stock = shop.shop_with_stock()
    karim = shop.customer(name="Karim")
    invoice = shop.completed_invoice(stock["product"]["id"], customer_id=karim["id"])
    method_id = shop.default_method_id()

    payment = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "250.00"}, headers=shop.headers
    ).json()

    by_customer = shop.client.get(f"/api/v1/payments?customer_id={karim['id']}", headers=shop.headers).json()
    assert by_customer["meta"]["total"] == 1
    assert by_customer["items"][0]["id"] == payment["id"]

    by_invoice = shop.client.get(f"/api/v1/payments?invoice_id={invoice['id']}", headers=shop.headers).json()
    assert by_invoice["meta"]["total"] == 1

    by_method = shop.client.get(f"/api/v1/payments?payment_method_id={999999}", headers=shop.headers).json()
    assert by_method["meta"]["total"] == 0

    detail = shop.client.get(f"/api/v1/payments/{payment['id']}", headers=shop.headers)
    assert detail.status_code == 200
    assert detail.json()["payment_method"]["id"] == method_id
    assert detail.json()["invoice"]["invoice_no"] == invoice["invoice_no"]


def test_payment_validation(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    invoice = shop.completed_invoice(stock["product"]["id"])
    method_id = shop.default_method_id()

    zero = shop.client.post(
        "/api/v1/payments", json={"invoice_id": invoice["id"], "payment_method_id": method_id, "amount": "0"}, headers=shop.headers
    )
    assert zero.status_code == 422
    assert error_code(zero) == "validation_error"

    missing_invoice = shop.client.post(
        "/api/v1/payments", json={"invoice_id": 999999, "payment_method_id": method_id, "amount": "10.00"}, headers=shop.headers
    )
    assert missing_invoice.status_code == 422
    assert error_code(missing_invoice) == "invalid_reference"

    assert shop.client.get("/api/v1/payments/999999", headers=shop.headers).status_code == 404


def test_other_tenants_payments_are_invisible(client, db) -> None:
    shop_a = _shop(client, db)
    shop_b = _shop(client, db)
    stock = shop_a.shop_with_stock()
    invoice = shop_a.completed_invoice(stock["product"]["id"])
    shop_a.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": shop_a.default_method_id(), "amount": "50.00"},
        headers=shop_a.headers,
    )

    assert shop_b.client.get("/api/v1/payments", headers=shop_b.headers).json()["meta"]["total"] == 0
    assert shop_b.client.get(f"/api/v1/payments?invoice_id={invoice['id']}", headers=shop_b.headers).json()["meta"]["total"] == 0

    other = shop_b.client.post(
        "/api/v1/payments",
        json={"invoice_id": invoice["id"], "payment_method_id": shop_b.default_method_id(), "amount": "50.00"},
        headers=shop_b.headers,
    )
    assert other.status_code == 422
    assert error_code(other) == "invalid_reference"
