"""Module 8 — Stock (FIFO): layer creation, edit, delete, Stock In history, current & low stock."""

from __future__ import annotations

from datetime import date, timedelta

from tests.helpers import Shop, error_code


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


def _layer(shop: Shop, product_id: int, *, quantity="10", cost="600.00", stock_date=None, expect=201):
    return shop.client.post(
        "/api/v1/stock/layers",
        json={
            "product_id": product_id,
            "purchase_unit_cost": cost,
            "quantity": quantity,
            "stock_date": stock_date or date.today().isoformat(),
        },
        headers=shop.headers,
    )


def test_add_stock_creates_unlocked_layer(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    layers = shop.client.get("/api/v1/stock/layers", headers=shop.headers).json()["items"]
    assert len(layers) == 1
    layer = layers[0]
    assert layer["product"]["code"] == stock["product"]["code"]
    assert layer["quantity"] == "10.000"
    assert layer["remaining_quantity"] == "10.000"
    assert layer["sold_quantity"] == "0.000"
    assert layer["is_locked"] is False
    assert layer["purchase_unit_cost"] == "600.00"
    assert layer["created_by"] == shop.user["id"]

    fetched = shop.client.get(f"/api/v1/stock/layers/{layer['id']}", headers=shop.headers)
    assert fetched.status_code == 200
    assert fetched.json() == layer


def test_stock_validation(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    product = shop.product(category["id"])

    zero = _layer(shop, product["id"], quantity="0")
    assert zero.status_code == 422
    assert error_code(zero) == "validation_error"

    negative_cost = _layer(shop, product["id"], cost="-1")
    assert negative_cost.status_code == 422

    unknown = _layer(shop, 999999)
    assert unknown.status_code == 404
    assert error_code(unknown) == "not_found"

    other = Shop.new(client)
    other_category = other.category()
    foreign = other.product(other_category["id"])
    foreign_layer = _layer(shop, foreign["id"])
    assert foreign_layer.status_code == 404


def test_stock_list_and_current_stock(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock(quantity="10")
    product_id = stock["product"]["id"]
    shop.stock(product_id, quantity="5", cost="800.00", stock_date=(date.today() - timedelta(days=1)).isoformat())

    stock_page = shop.client.get("/api/v1/stock", headers=shop.headers).json()
    assert stock_page["meta"]["total"] == 1
    item = stock_page["items"][0]
    assert item["product_id"] == product_id
    assert item["stock"] == "15.000"
    assert item["category"] == "Electronics"
    assert item["is_low_stock"] is False

    # List search and category filter
    assert shop.client.get("/api/v1/stock?search=laptop", headers=shop.headers).json()["items"][0]["name"] == "Laptop"
    assert shop.client.get("/api/v1/stock?search=phone", headers=shop.headers).json()["items"] == []


def test_low_stock_list_uses_lowest_quantity(client, db) -> None:
    shop = _shop(client, db)
    shop.client.put(
        "/api/v1/business-settings",
        json={"business_name": "Store", "vat_percentage": "0", "lowest_quantity": "3", "currency_code": "BDT", "invoice_type": "standard"},
        headers=shop.headers,
    )
    category = shop.category()
    low = shop.product(category["id"], name="Low")
    ok = shop.product(category["id"], name="Ok")
    shop.stock(low["id"], quantity="3")
    shop.stock(ok["id"], quantity="4")

    page = shop.client.get("/api/v1/stock/low", headers=shop.headers).json()
    assert [item["name"] for item in page["items"]] == ["Low"]
    assert page["items"][0]["lowest_quantity"] == "3.000"
    assert page["items"][0]["is_low_stock"] is True


def test_stock_in_history_filters_by_product_and_date(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    product = shop.product(category["id"])
    other = shop.product(category["id"], name="Mouse")
    today = date.today()
    shop.stock(product["id"], stock_date=today.isoformat())
    shop.stock(product["id"], stock_date=(today - timedelta(days=10)).isoformat())
    shop.stock(other["id"], stock_date=today.isoformat())

    all_layers = shop.client.get("/api/v1/stock/layers", headers=shop.headers).json()
    assert all_layers["meta"]["total"] == 3
    assert [layer["stock_date"] for layer in all_layers["items"]] == [today.isoformat(), today.isoformat(), (today - timedelta(days=10)).isoformat()]

    only_product = shop.client.get(f"/api/v1/stock/layers?product_id={product['id']}", headers=shop.headers).json()
    assert only_product["meta"]["total"] == 2

    only_recent = shop.client.get(
        f"/api/v1/stock/layers?from={(today - timedelta(days=2)).isoformat()}&to={today.isoformat()}", headers=shop.headers
    ).json()
    assert only_recent["meta"]["total"] == 2


def test_update_and_delete_unsold_layer(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    layer_id = shop.client.get("/api/v1/stock/layers", headers=shop.headers).json()["items"][0]["id"]

    updated = shop.client.patch(
        f"/api/v1/stock/layers/{layer_id}", json={"quantity": "12", "purchase_unit_cost": "550.25"}, headers=shop.headers
    )
    assert updated.status_code == 200
    assert updated.json()["quantity"] == "12.000"
    assert updated.json()["remaining_quantity"] == "12.000"
    assert updated.json()["purchase_unit_cost"] == "550.25"

    assert shop.client.delete(f"/api/v1/stock/layers/{layer_id}", headers=shop.headers).status_code == 204
    assert shop.client.get(f"/api/v1/stock/layers/{layer_id}", headers=shop.headers).status_code == 404
    assert shop.client.get(f"/api/v1/products/{stock['product']['id']}", headers=shop.headers).json()["stock"] == "0"


def test_sold_layer_is_locked(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock(quantity="10")
    shop.completed_invoice(stock["product"]["id"], quantity="4")
    layer = shop.client.get("/api/v1/stock/layers", headers=shop.headers).json()["items"][0]
    assert layer["sold_quantity"] == "4.000"
    assert layer["remaining_quantity"] == "6.000"
    assert layer["is_locked"] is True

    edit = shop.client.patch(f"/api/v1/stock/layers/{layer['id']}", json={"quantity": "20"}, headers=shop.headers)
    assert edit.status_code == 409
    assert error_code(edit) == "layer_locked"

    delete = shop.client.delete(f"/api/v1/stock/layers/{layer['id']}", headers=shop.headers)
    assert delete.status_code == 409
    assert error_code(delete) == "layer_locked"


def test_stock_needs_stock_menu(client, db) -> None:
    shop = _shop(client, db)
    salesman = shop.new_user(role="salesman")
    headers = {"Authorization": f"Bearer {shop.token_for(salesman['email'])}"}
    denied = shop.client.get("/api/v1/stock", headers=headers)
    assert denied.status_code == 403
    assert error_code(denied) == "menu_access_denied"
