"""Reusable test helpers: registration, tokens, menu seeding, and business-data builders."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import date
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import text

DEFAULT_PASSWORD = "Passw0rd!23"

# Exact menu list from `seed_menus.py` (id, name, parent_id, position) and per-role defaults
MENU_SEED = [
    (1, "Dashboard", None, 1),
    (2, "Products", None, 2),
    (3, "Categories", 2, 1),
    (4, "Attributes", 2, 2),
    (5, "Stock", None, 3),
    (6, "Sales invoices", None, 4),
    (7, "Payments", 6, 1),
    (8, "Returns", 6, 2),
    (9, "Wastage", 5, 1),
    (10, "Customers", None, 5),
    (11, "Expenses", None, 6),
    (12, "Reports", None, 7),
    (13, "Users", None, 8),
    (14, "Payment methods", None, 9),
    (15, "Business settings", None, 10),
]
ROLE_MENU_IDS = {
    "admin": range(1, 16),
    "manager": range(1, 13),
    "salesman": (1, 6, 7, 8, 10),
}
MENU_ID_BY_NAME = {name: menu_id for menu_id, name, _, _ in MENU_SEED}

# 1x1 pixel PNG (file-type detection looks at the first few bytes)
PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
    b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


def unique_email(prefix: str = "owner") -> str:
    return f"{prefix}.{uuid.uuid4().hex[:10]}@binova-test.com"


def register(
    client: TestClient,
    *,
    name: str = "Rahman Store",
    email: str | None = None,
    password: str = DEFAULT_PASSWORD,
) -> dict[str, Any]:
    """Register a new tenant + admin; asserts 201, `token_type` and admin role, and returns the body with token."""
    response = client.post(
        "/api/v1/auth/register",
        json={"name": name, "email": email or unique_email(), "password": password},
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["role"] == "admin"
    assert body["user"]["status"] == "active"
    return body


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def login(client: TestClient, email: str, password: str = DEFAULT_PASSWORD) -> dict[str, Any]:
    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text
    return response.json()


def error_code(response) -> str:
    """Every error has the same format: `{"error": {"code": ...}}`"""
    payload = response.json()
    assert "error" in payload, payload
    return payload["error"]["code"]


def seed_menus(db) -> None:
    """Alembic migrations contain no menu data; insert the same data as `seed_menus.py` here.

    `db` is a sync Session (easiest way to run SQL directly in tests).
    """
    db.execute(text("TRUNCATE TABLE user_menus, role_default_menus, menus RESTART IDENTITY CASCADE"))
    for menu_id, name, parent_id, position in MENU_SEED:
        db.execute(
            text("INSERT INTO menus (id, name, parent_id, position) OVERRIDING SYSTEM VALUE VALUES (:id, :name, :parent, :pos)"),
            {"id": menu_id, "name": name, "parent": parent_id, "pos": position},
        )
    db.execute(text("SELECT setval(pg_get_serial_sequence('menus', 'id'), 15)"))
    for role, ids in ROLE_MENU_IDS.items():
        for menu_id in ids:
            db.execute(
                text("INSERT INTO role_default_menus (role, menu_id) VALUES (:role, :menu_id)"),
                {"role": role, "menu_id": menu_id},
            )
    db.commit()


@dataclass
class Shop:
    """One tenant's admin; small helpers for each step (keeps tests readable)."""

    client: TestClient
    token: str
    user: dict[str, Any]

    @property
    def headers(self) -> dict[str, str]:
        return auth_headers(self.token)

    @property
    def tenant_id(self) -> int:
        return self.user["tenant_id"]

    @classmethod
    def new(cls, client: TestClient, *, seed: Any = None) -> Shop:
        """Register a tenant; if `seed` is given, seed menus first."""
        if seed is not None:
            seed_menus(seed)
        body = register(client)
        return cls(client, body["access_token"], body["user"])

    # ---------- auth ----------

    def new_user(self, *, role: str = "salesman", name: str = "Sumon", password: str = DEFAULT_PASSWORD) -> dict[str, Any]:
        """Create a new user as admin; the role's default menus are copied."""
        response = self.client.post(
            "/api/v1/users",
            json={"name": name, "email": unique_email(role), "password": password, "role": role},
            headers=self.headers,
        )
        assert response.status_code == 201, response.text
        return response.json()

    def token_for(self, email: str, password: str = DEFAULT_PASSWORD) -> str:
        return login(self.client, email, password)["access_token"]

    # ---------- setup data ----------

    def category(self, name: str = "Electronics") -> dict[str, Any]:
        response = self.client.post("/api/v1/categories", json={"name": name}, headers=self.headers)
        assert response.status_code == 201, response.text
        return response.json()

    def attribute(self, attr_type: str, name: str) -> dict[str, Any]:
        response = self.client.post(f"/api/v1/attributes/{attr_type}", json={"name": name}, headers=self.headers)
        assert response.status_code == 201, response.text
        return response.json()

    def product(self, category_id: int, *, name: str = "Laptop", price: str = "1000.00", **extra: Any) -> dict[str, Any]:
        response = self.client.post(
            "/api/v1/products",
            json={"name": name, "category_id": category_id, "sales_price": price, **extra},
            headers=self.headers,
        )
        assert response.status_code == 201, response.text
        return response.json()

    def stock(self, product_id: int, *, quantity: str = "10", cost: str = "600.00", stock_date: str | None = None) -> dict[str, Any]:
        response = self.client.post(
            "/api/v1/stock/layers",
            json={
                "product_id": product_id,
                "purchase_unit_cost": cost,
                "quantity": quantity,
                "stock_date": stock_date or date.today().isoformat(),
            },
            headers=self.headers,
        )
        assert response.status_code == 201, response.text
        return response.json()

    def customer(self, *, name: str = "Karim Ahmed", phone: str | None = None) -> dict[str, Any]:
        response = self.client.post(
            "/api/v1/customers",
            json={"name": name, "phone": phone or f"017{uuid.uuid4().int % 10**8:08d}"},
            headers=self.headers,
        )
        assert response.status_code == 201, response.text
        return response.json()

    def payment_method(self, name: str = "Nagad") -> dict[str, Any]:
        response = self.client.post("/api/v1/payment-methods", json={"name": name}, headers=self.headers)
        assert response.status_code == 201, response.text
        return response.json()

    def default_method_id(self) -> int:
        methods = self.client.get("/api/v1/payment-methods?status=active", headers=self.headers).json()
        assert methods
        return methods[0]["id"]

    def invoice(
        self,
        product_id: int,
        *,
        quantity: str = "1",
        customer_id: int | None = None,
        discount: str = "0",
        unit_price: str | None = None,
    ) -> dict[str, Any]:
        line: dict[str, Any] = {"product_id": product_id, "quantity": quantity}
        if unit_price is not None:
            line["unit_price"] = unit_price
        payload: dict[str, Any] = {"lines": [line], "invoice_discount_amount": discount}
        if customer_id is not None:
            payload["customer_id"] = customer_id
        response = self.client.post("/api/v1/invoices", json=payload, headers=self.headers)
        assert response.status_code == 201, response.text
        return response.json()

    def completed_invoice(self, product_id: int, *, quantity: str = "1", customer_id: int | None = None) -> dict[str, Any]:
        invoice = self.invoice(product_id, quantity=quantity, customer_id=customer_id)
        response = self.client.post(f"/api/v1/invoices/{invoice['id']}/complete", headers=self.headers)
        assert response.status_code == 200, response.text
        return response.json()

    def expense_category(self, name: str = "Rent") -> dict[str, Any]:
        response = self.client.post("/api/v1/expense-categories", json={"name": name}, headers=self.headers)
        assert response.status_code == 201, response.text
        return response.json()

    def expense(self, category_id: int, *, amount: str = "500.00", title: str = "Shop rent") -> dict[str, Any]:
        response = self.client.post(
            "/api/v1/expenses",
            json={"expense_category_id": category_id, "title": title, "amount": amount},
            headers=self.headers,
        )
        assert response.status_code == 201, response.text
        return response.json()

    def shop_with_stock(self, *, quantity: str = "10", cost: str = "600.00", price: str = "1000.00") -> dict[str, Any]:
        """Category → product → stock, all three at once."""
        category = self.category()
        product = self.product(category["id"], price=price)
        self.stock(product["id"], quantity=quantity, cost=cost)
        return {"category": category, "product": product}
