"""Module 4 — Business settings: everyone can view, only Admin can update; logo upload."""

from __future__ import annotations

from tests.helpers import PNG_BYTES, Shop


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


def _settings(shop: Shop) -> dict:
    response = shop.client.get("/api/v1/business-settings", headers=shop.headers)
    assert response.status_code == 200, response.text
    return response.json()


def test_register_creates_settings_from_business_name(client, db) -> None:
    shop = _shop(client, db)
    settings = _settings(shop)
    assert settings["business_name"] == "Rahman Store"
    assert settings["tenant_id"] == shop.tenant_id
    assert settings["currency_code"] == "BDT"
    assert settings["invoice_type"] == "standard"
    assert settings["vat_percentage"] == "0.00"
    assert settings["lowest_quantity"] == "0.000"
    assert settings["logo_url"] is None


def test_update_settings_saves_everything(client, db) -> None:
    shop = _shop(client, db)
    payload = {
        "business_name": "Rahman Traders",
        "email": "hello@rahman.example",
        "phone": "01712345678",
        "address": "12 Mirpur Road, Dhaka",
        "vat_percentage": "7.50",
        "lowest_quantity": "5",
        "currency_code": "USD",
        "invoice_type": "thermal",
    }
    response = shop.client.put("/api/v1/business-settings", json=payload, headers=shop.headers)
    assert response.status_code == 200, response.text
    body = response.json()
    for key, value in payload.items():
        if key in ("vat_percentage", "lowest_quantity"):
            assert float(body[key]) == float(value)
        else:
            assert body[key] == value

    # Persists after reload
    assert _settings(shop)["business_name"] == "Rahman Traders"


def test_settings_validation(client, db) -> None:
    shop = _shop(client, db)
    base = {
        "business_name": "Store",
        "vat_percentage": "0",
        "lowest_quantity": "0",
        "currency_code": "BDT",
        "invoice_type": "standard",
    }
    for bad, field in (
        ({"vat_percentage": "101"}, "vat_percentage"),
        ({"currency_code": "usd"}, "currency_code"),
        ({"invoice_type": "a4"}, "invoice_type"),
        ({"business_name": "  "}, "business_name"),
    ):
        response = shop.client.put("/api/v1/business-settings", json={**base, **bad}, headers=shop.headers)
        assert response.status_code == 422, (bad, response.text)
        details = {item["field"] for item in response.json()["error"]["details"]}
        assert field in details


def test_settings_are_readable_but_not_writable_by_non_admin(client, db) -> None:
    shop = _shop(client, db)
    manager = shop.new_user(role="manager")
    headers = {"Authorization": f"Bearer {shop.token_for(manager['email'])}"}

    assert shop.client.get("/api/v1/business-settings", headers=headers).status_code == 200
    write = shop.client.put(
        "/api/v1/business-settings",
        json={"business_name": "Hacked", "vat_percentage": "0", "lowest_quantity": "0", "currency_code": "BDT", "invoice_type": "standard"},
        headers=headers,
    )
    assert write.status_code == 403
    assert write.json()["error"]["code"] == "admin_only"


def test_logo_upload_and_remove(client, db) -> None:
    shop = _shop(client, db)

    uploaded = shop.client.post(
        "/api/v1/business-settings/logo",
        files={"file": ("logo.png", PNG_BYTES, "image/png")},
        headers=shop.headers,
    )
    assert uploaded.status_code == 200, uploaded.text
    url = uploaded.json()["logo_url"]
    assert url.startswith(f"/uploads/logos/{shop.tenant_id}/")
    assert url.endswith(".png")

    # The file was actually saved and is reachable at its static URL
    assert shop.client.get(url).status_code == 200
    assert shop.client.get(url).headers["content-type"] == "image/png"

    removed = shop.client.delete("/api/v1/business-settings/logo", headers=shop.headers)
    assert removed.status_code == 200
    assert removed.json()["logo_url"] is None
    assert shop.client.get(url).status_code == 404


def test_logo_rejects_bad_type_size_and_empty_file(client, db) -> None:
    shop = _shop(client, db)
    not_image = shop.client.post(
        "/api/v1/business-settings/logo", files={"file": ("notes.txt", b"hello", "text/plain")}, headers=shop.headers
    )
    assert not_image.status_code == 415
    assert not_image.json()["error"]["code"] == "unsupported_file_type"

    empty = shop.client.post(
        "/api/v1/business-settings/logo", files={"file": ("empty.png", b"", "image/png")}, headers=shop.headers
    )
    assert empty.status_code == 422
    assert empty.json()["error"]["code"] == "empty_file"

    oversized = shop.client.post(
        "/api/v1/business-settings/logo",
        files={"file": ("big.jpg", b"\xff\xd8\xff" + b"0" * (2 * 1024 * 1024 + 10), "image/jpeg")},
        headers=shop.headers,
    )
    assert oversized.status_code == 413
    assert oversized.json()["error"]["code"] == "file_too_large"


def test_new_logo_replaces_the_old_file(client, db) -> None:
    shop = _shop(client, db)
    first = shop.client.post(
        "/api/v1/business-settings/logo", files={"file": ("a.png", PNG_BYTES, "image/png")}, headers=shop.headers
    ).json()["logo_url"]
    second = shop.client.post(
        "/api/v1/business-settings/logo", files={"file": ("b.webp", b"RIFF\x00\x00\x00\x00WEBPVP8 ", "image/webp")}, headers=shop.headers
    ).json()["logo_url"]
    assert second != first
    assert second.endswith(".webp")
    assert shop.client.get(first).status_code == 404
    assert shop.client.get(second).status_code == 200
