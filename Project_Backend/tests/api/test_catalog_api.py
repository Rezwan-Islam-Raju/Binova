"""Modules 5, 6, 7 — Attributes, categories, products."""

from __future__ import annotations

from tests.helpers import PNG_BYTES, Shop, error_code

ATTRIBUTE_TYPES = ("colors", "units", "sizes", "weights")


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


# ---------- Attributes (colors / units / sizes / weights share the same API) ----------


def test_attributes_crud_for_all_four_types(client, db) -> None:
    shop = _shop(client, db)
    for attr_type in ATTRIBUTE_TYPES:
        created = shop.client.post(f"/api/v1/attributes/{attr_type}", json={"name": "Red"}, headers=shop.headers)
        assert created.status_code == 201, created.text
        item = created.json()
        assert item["name"] == "Red"

        listed = shop.client.get(f"/api/v1/attributes/{attr_type}", headers=shop.headers).json()
        assert [a["name"] for a in listed] == ["Red"]

        renamed = shop.client.patch(f"/api/v1/attributes/{attr_type}/{item['id']}", json={"name": "Crimson"}, headers=shop.headers)
        assert renamed.status_code == 200
        assert renamed.json()["name"] == "Crimson"

        deleted = shop.client.delete(f"/api/v1/attributes/{attr_type}/{item['id']}", headers=shop.headers)
        assert deleted.status_code == 204
        assert shop.client.get(f"/api/v1/attributes/{attr_type}", headers=shop.headers).json() == []


def test_attribute_names_are_case_insensitively_unique(client, db) -> None:
    shop = _shop(client, db)
    shop.attribute("colors", "Red")
    duplicate = shop.client.post("/api/v1/attributes/colors", json={"name": "red"}, headers=shop.headers)
    assert duplicate.status_code == 409
    assert error_code(duplicate) == "name_taken"

    blue = shop.attribute("colors", "Blue")
    rename = shop.client.patch(f"/api/v1/attributes/colors/{blue['id']}", json={"name": "RED"}, headers=shop.headers)
    assert rename.status_code == 409

    # The same name in a different type is fine
    assert shop.client.post("/api/v1/attributes/sizes", json={"name": "Red"}, headers=shop.headers).status_code == 201


def test_attribute_search_is_alphabetical(client, db) -> None:
    shop = _shop(client, db)
    for name in ("Medium", "Large", "Small"):
        shop.attribute("units", name)
    listed = shop.client.get("/api/v1/attributes/units?search=la", headers=shop.headers).json()
    assert [a["name"] for a in listed] == ["Large"]


def test_attribute_in_use_cannot_be_deleted_and_validates(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    color = shop.attribute("colors", "Black")
    product = shop.product(category["id"], color_id=color["id"])

    blocked = shop.client.delete(f"/api/v1/attributes/colors/{color['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "attribute_in_use"

    # Once detached from the product, the attribute can be deleted
    detached = shop.client.patch(f"/api/v1/products/{product['id']}", json={"color_id": None}, headers=shop.headers)
    assert detached.status_code == 200
    assert detached.json()["color"] is None
    assert shop.client.delete(f"/api/v1/attributes/colors/{color['id']}", headers=shop.headers).status_code == 204


def test_attribute_endpoints_validate_type_and_access(client, db) -> None:
    shop = _shop(client, db)
    bad_type = shop.client.get("/api/v1/attributes/shades", headers=shop.headers)
    assert bad_type.status_code == 422
    assert error_code(bad_type) == "validation_error"

    blank = shop.client.post("/api/v1/attributes/colors", json={"name": "   "}, headers=shop.headers)
    assert blank.status_code == 422

    missing = shop.client.patch("/api/v1/attributes/colors/999999", json={"name": "X"}, headers=shop.headers)
    assert missing.status_code == 404
    assert error_code(missing) == "not_found"

    # salesman: no Attributes menu
    salesman = shop.new_user(role="salesman")
    headers = {"Authorization": f"Bearer {shop.token_for(salesman['email'])}"}
    denied = shop.client.get("/api/v1/attributes/colors", headers=headers)
    assert denied.status_code == 403
    assert error_code(denied) == "menu_access_denied"


# ---------- Categories ----------


def test_categories_crud_and_unique_name(client, db) -> None:
    shop = _shop(client, db)
    first = shop.category("Electronics")
    second = shop.category("Furniture")
    assert (first["position"], second["position"]) == (1, 2)

    duplicate = shop.client.post("/api/v1/categories", json={"name": "electronics"}, headers=shop.headers)
    assert duplicate.status_code == 409
    assert error_code(duplicate) == "name_taken"

    renamed = shop.client.patch(f"/api/v1/categories/{second['id']}", json={"name": "Home"}, headers=shop.headers)
    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Home"

    fetched = shop.client.get(f"/api/v1/categories/{first['id']}", headers=shop.headers)
    assert fetched.json()["name"] == "Electronics"

    assert shop.client.delete(f"/api/v1/categories/{second['id']}", headers=shop.headers).status_code == 204
    assert [c["name"] for c in shop.client.get("/api/v1/categories", headers=shop.headers).json()] == ["Electronics"]


def test_category_reorder_saves_full_order(client, db) -> None:
    shop = _shop(client, db)
    ids = [shop.category(name)["id"] for name in ("A", "B", "C")]

    reordered = shop.client.put("/api/v1/categories/reorder", json={"ids": [ids[2], ids[0], ids[1]]}, headers=shop.headers)
    assert reordered.status_code == 200
    assert [c["name"] for c in reordered.json()] == ["C", "A", "B"]
    assert [c["position"] for c in reordered.json()] == [1, 2, 3]

    # Missing an id or sending one twice → 422
    partial = shop.client.put("/api/v1/categories/reorder", json={"ids": [ids[0], ids[1]]}, headers=shop.headers)
    assert partial.status_code == 422
    assert error_code(partial) == "invalid_order"
    doubled = shop.client.put("/api/v1/categories/reorder", json={"ids": [ids[0], ids[0], ids[1], ids[2]]}, headers=shop.headers)
    assert doubled.status_code == 422


def test_category_with_products_cannot_be_deleted(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category("Electronics")
    shop.product(category["id"])

    blocked = shop.client.delete(f"/api/v1/categories/{category['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "category_has_products"


def test_category_image_upload_and_remove(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    uploaded = shop.client.post(
        f"/api/v1/categories/{category['id']}/image", files={"file": ("cat.png", PNG_BYTES, "image/png")}, headers=shop.headers
    )
    assert uploaded.status_code == 200, uploaded.text
    url = uploaded.json()["image_url"]
    assert url.startswith(f"/uploads/categories/{shop.tenant_id}/")
    assert shop.client.get(url).status_code == 200

    removed = shop.client.delete(f"/api/v1/categories/{category['id']}/image", headers=shop.headers)
    assert removed.status_code == 200
    assert removed.json()["image_url"] is None
    assert shop.client.get(url).status_code == 404


def test_other_tenants_category_is_invisible(client, db) -> None:
    first = _shop(client, db)
    second = Shop.new(client)
    foreign = second.category("Foreign")

    assert first.client.get(f"/api/v1/categories/{foreign['id']}", headers=first.headers).status_code == 404
    assert first.client.patch(f"/api/v1/categories/{foreign['id']}", json={"name": "X"}, headers=first.headers).status_code == 404
    assert first.client.delete(f"/api/v1/categories/{foreign['id']}", headers=first.headers).status_code == 404
    assert first.client.get("/api/v1/categories", headers=first.headers).json() == []


# ---------- Products ----------


def test_product_codes_are_generated_per_tenant(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    first = shop.product(category["id"], name="Laptop")
    second = shop.product(category["id"], name="Mouse")
    assert (first["code"], second["code"]) == ("PRD-0001", "PRD-0002")
    assert (first["position"], second["position"]) == (1, 2)
    assert first["stock"] == "0"
    assert first["is_low_stock"] is True

    # A new tenant starts again from PRD-0001
    other = Shop.new(client)
    other_category = other.category()
    assert other.product(other_category["id"])["code"] == "PRD-0001"


def test_product_create_validates_references(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()

    unknown_category = shop.client.post(
        "/api/v1/products", json={"name": "Ghost", "category_id": 999999, "sales_price": "1"}, headers=shop.headers
    )
    assert unknown_category.status_code == 422
    assert error_code(unknown_category) == "invalid_reference"

    other = Shop.new(client)
    foreign_category = other.category()
    foreign_ref = shop.client.post(
        "/api/v1/products", json={"name": "Ghost", "category_id": foreign_category["id"], "sales_price": "1"}, headers=shop.headers
    )
    assert foreign_ref.status_code == 422

    negative = shop.client.post(
        "/api/v1/products", json={"name": "Ghost", "category_id": category["id"], "sales_price": "-1"}, headers=shop.headers
    )
    assert negative.status_code == 422
    assert error_code(negative) == "validation_error"


def test_product_stock_low_stock_and_filters(client, db) -> None:
    shop = _shop(client, db)
    client = shop.client
    client.put(
        "/api/v1/business-settings",
        json={"business_name": "Rahman Store", "vat_percentage": "0", "lowest_quantity": "5", "currency_code": "BDT", "invoice_type": "standard"},
        headers=shop.headers,
    )
    category = shop.category()
    laptop = shop.product(category["id"], name="Laptop")
    mouse = shop.product(category["id"], name="Mouse")
    shop.stock(laptop["id"], quantity="20")
    shop.stock(mouse["id"], quantity="5")

    current = client.get(f"/api/v1/products/{mouse['id']}", headers=shop.headers).json()
    assert current["stock"] == "5.000"
    assert current["is_low_stock"] is True  # stock == lowest
    assert client.get(f"/api/v1/products/{laptop['id']}", headers=shop.headers).json()["is_low_stock"] is False

    low = client.get("/api/v1/products?low_stock=true", headers=shop.headers).json()
    assert [p["name"] for p in low["items"]] == ["Mouse"]
    plenty = client.get("/api/v1/products?low_stock=false", headers=shop.headers).json()
    assert [p["name"] for p in plenty["items"]] == ["Laptop"]

    by_code = client.get("/api/v1/products?search=prd-0002", headers=shop.headers).json()
    assert [p["name"] for p in by_code["items"]] == ["Mouse"]
    by_category = client.get(f"/api/v1/products?category_id={category['id']}", headers=shop.headers).json()
    assert by_category["meta"]["total"] == 2


def test_product_update_status_and_reorder(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    a = shop.product(category["id"], name="A")
    b = shop.product(category["id"], name="B")
    c = shop.product(category["id"], name="C")

    updated = shop.client.patch(f"/api/v1/products/{a['id']}", json={"name": "Alpha", "sales_price": "1500.50"}, headers=shop.headers)
    assert updated.status_code == 200
    assert updated.json()["name"] == "Alpha"
    assert updated.json()["sales_price"] == "1500.50"

    no_category = shop.client.patch(f"/api/v1/products/{a['id']}", json={"category_id": None}, headers=shop.headers)
    assert no_category.status_code == 422
    assert error_code(no_category) == "category_required"

    inactive = shop.client.patch(f"/api/v1/products/{b['id']}/status", json={"status": "inactive"}, headers=shop.headers)
    assert inactive.json()["status"] == "inactive"
    only_active = shop.client.get("/api/v1/products?status=active", headers=shop.headers).json()
    assert {p["name"] for p in only_active["items"]} == {"Alpha", "C"}

    reorder = shop.client.put("/api/v1/products/reorder", json={"ids": [c["id"], a["id"], b["id"]]}, headers=shop.headers)
    assert reorder.status_code == 200
    ordered = shop.client.get("/api/v1/products", headers=shop.headers).json()["items"]
    assert [p["name"] for p in ordered] == ["C", "Alpha", "B"]

    bad = shop.client.put("/api/v1/products/reorder", json={"ids": [a["id"], a["id"]]}, headers=shop.headers)
    assert bad.status_code == 422
    assert error_code(bad) == "invalid_order"
    foreign = shop.client.put("/api/v1/products/reorder", json={"ids": [999999]}, headers=shop.headers)
    assert foreign.status_code == 422


def test_product_delete_rules_and_image(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    product = shop.product(category["id"])

    uploaded = shop.client.post(
        f"/api/v1/products/{product['id']}/image", files={"file": ("p.png", PNG_BYTES, "image/png")}, headers=shop.headers
    )
    assert uploaded.status_code == 200
    url = uploaded.json()["image_url"]
    assert url.startswith(f"/uploads/products/{shop.tenant_id}/")
    assert shop.client.get(url).status_code == 200

    removed = shop.client.delete(f"/api/v1/products/{product['id']}/image", headers=shop.headers)
    assert removed.json()["image_url"] is None
    assert shop.client.get(url).status_code == 404

    # Cannot delete while there is stock
    shop.stock(product["id"], quantity="1")
    blocked = shop.client.delete(f"/api/v1/products/{product['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "product_in_use"

    # A product without stock can be deleted
    empty = shop.product(category["id"], name="Empty")
    assert shop.client.delete(f"/api/v1/products/{empty['id']}", headers=shop.headers).status_code == 204
    assert shop.client.get(f"/api/v1/products/{empty['id']}", headers=shop.headers).status_code == 404


def test_list_products_is_open_to_sales_invoices_menu(client, db) -> None:
    shop = _shop(client, db)
    category = shop.category()
    shop.product(category["id"])
    salesman = shop.new_user(role="salesman")
    headers = {"Authorization": f"Bearer {shop.token_for(salesman['email'])}"}

    # The Sales invoices menu exists, so products can be looked up for an invoice
    assert shop.client.get("/api/v1/products", headers=headers).status_code == 200
    assert shop.client.get(f"/api/v1/categories", headers=headers).status_code == 403
    # But creating a new product requires the Products menu
    create = shop.client.post("/api/v1/products", json={"name": "X", "category_id": category["id"], "sales_price": "1"}, headers=headers)
    assert create.status_code == 403
    assert error_code(create) == "menu_access_denied"
