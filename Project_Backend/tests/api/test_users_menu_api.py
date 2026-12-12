"""Modules 2 & 3 — Users, roles, menu permissions."""

from __future__ import annotations

from tests.helpers import DEFAULT_PASSWORD, MENU_ID_BY_NAME, Shop, error_code, unique_email


def _shop(client, db) -> Shop:
    return Shop.new(client, seed=db)


# ---------- My profile ----------


def test_profile_can_change_name_but_not_email(client, db) -> None:
    shop = _shop(client, db)
    before = client.get("/api/v1/users/me", headers=shop.headers)
    assert before.status_code == 200
    assert before.json()["email"] == shop.user["email"]

    updated = client.patch("/api/v1/users/me", json={"name": "Rahman Traders"}, headers=shop.headers)
    assert updated.status_code == 200
    assert updated.json()["name"] == "Rahman Traders"
    assert updated.json()["email"] == shop.user["email"]

    # The email field is not in the schema, so it is ignored even if sent
    ignored = client.patch("/api/v1/users/me", json={"name": "Again", "email": unique_email()}, headers=shop.headers)
    assert ignored.status_code == 200
    assert ignored.json()["email"] == shop.user["email"]


def test_change_password_checks_current_password(client) -> None:
    shop = Shop.new(client)

    wrong = client.post(
        "/api/v1/users/me/change-password",
        json={"current_password": "not-my-password", "new_password": "AnotherPass!1"},
        headers=shop.headers,
    )
    assert wrong.status_code == 400
    assert error_code(wrong) == "wrong_password"

    same = client.post(
        "/api/v1/users/me/change-password",
        json={"current_password": DEFAULT_PASSWORD, "new_password": DEFAULT_PASSWORD},
        headers=shop.headers,
    )
    assert same.status_code == 400
    assert error_code(same) == "same_password"

    changed = client.post(
        "/api/v1/users/me/change-password",
        json={"current_password": DEFAULT_PASSWORD, "new_password": "AnotherPass!1"},
        headers=shop.headers,
    )
    assert changed.status_code == 200
    assert shop.token_for(shop.user["email"], "AnotherPass!1")


def test_change_password_validates_length(client, db) -> None:
    shop = _shop(client, db)
    response = client.post(
        "/api/v1/users/me/change-password",
        json={"current_password": DEFAULT_PASSWORD, "new_password": "short"},
        headers=shop.headers,
    )
    assert response.status_code == 422
    assert error_code(response) == "validation_error"


# ---------- User management (Admin) ----------


def test_roles_list(client, db) -> None:
    shop = _shop(client, db)
    response = client.get("/api/v1/roles", headers=shop.headers)
    assert response.status_code == 200
    assert [role["key"] for role in response.json()] == ["admin", "manager", "salesman"]
    assert all(role["label"] and role["description"] for role in response.json())


def test_create_user_copies_role_default_menus(client, db) -> None:
    shop = _shop(client, db)
    salesman = shop.new_user(role="salesman")
    assert salesman["role"] == "salesman"
    assert salesman["status"] == "active"

    menus = client.get(f"/api/v1/users/{salesman['id']}/menus", headers=shop.headers).json()["menus"]
    assert {menu["name"] for menu in menus} == {"Dashboard", "Sales invoices", "Payments", "Returns", "Customers"}

    # The new user can log in and sees their own menus
    salesman_token = shop.token_for(salesman["email"])
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {salesman_token}"}).json()
    assert len(me["menus"]) == 5


def test_create_user_blocks_duplicate_email(client, db) -> None:
    shop = _shop(client, db)
    email = unique_email("manager")
    payload = {"name": "Manager", "email": email, "password": DEFAULT_PASSWORD, "role": "manager"}
    assert client.post("/api/v1/users", json=payload, headers=shop.headers).status_code == 201
    duplicate = client.post("/api/v1/users", json=payload, headers=shop.headers)
    assert duplicate.status_code == 409
    assert error_code(duplicate) == "email_taken"


def test_list_users_filters_and_search(client, db) -> None:
    shop = _shop(client, db)
    shop.new_user(role="manager", name="Mina Manager")
    shop.new_user(role="salesman", name="Sumon Seller")

    managers = client.get("/api/v1/users?role=manager", headers=shop.headers).json()
    assert [user["role"] for user in managers["items"]] == ["manager"]

    found = client.get("/api/v1/users?search=sumon", headers=shop.headers).json()
    assert [user["name"] for user in found["items"]] == ["Sumon Seller"]
    assert found["meta"]["total"] == 1

    page = client.get("/api/v1/users?per_page=1&page=2", headers=shop.headers).json()
    assert len(page["items"]) == 1
    assert page["meta"]["last_page"] == 3

    too_many = client.get("/api/v1/users?per_page=500", headers=shop.headers)
    assert too_many.status_code == 422


def test_update_user_role_resets_menus(client, db) -> None:
    shop = _shop(client, db)
    user = shop.new_user(role="salesman")

    updated = client.patch(f"/api/v1/users/{user['id']}", json={"name": "Sumon Ahmed", "role": "manager"}, headers=shop.headers)
    assert updated.status_code == 200
    assert updated.json()["role"] == "manager"
    assert updated.json()["name"] == "Sumon Ahmed"

    menus = client.get(f"/api/v1/users/{user['id']}/menus", headers=shop.headers).json()["menus"]
    assert len(menus) == 12


def test_admin_cannot_change_own_role_or_deactivate_self(client, db) -> None:
    shop = _shop(client, db)
    role_change = client.patch(f"/api/v1/users/{shop.user['id']}", json={"role": "manager"}, headers=shop.headers)
    assert role_change.status_code == 409
    assert error_code(role_change) == "cannot_change_self"

    deactivate = client.patch(f"/api/v1/users/{shop.user['id']}/status", json={"status": "inactive"}, headers=shop.headers)
    assert deactivate.status_code == 409

    delete = client.delete(f"/api/v1/users/{shop.user['id']}", headers=shop.headers)
    assert delete.status_code == 409
    assert error_code(delete) == "cannot_change_self"


def test_inactive_user_cannot_login_or_use_old_token(client, db) -> None:
    shop = _shop(client, db)
    user = shop.new_user(role="salesman")
    user_token = shop.token_for(user["email"])
    user_headers = {"Authorization": f"Bearer {user_token}"}
    assert client.get("/api/v1/auth/me", headers=user_headers).status_code == 200

    response = client.patch(f"/api/v1/users/{user['id']}/status", json={"status": "inactive"}, headers=shop.headers)
    assert response.status_code == 200
    assert response.json()["status"] == "inactive"

    blocked = client.post("/api/v1/auth/login", json={"email": user["email"], "password": DEFAULT_PASSWORD})
    assert blocked.status_code == 403
    assert error_code(blocked) == "user_inactive"

    old_token = client.get("/api/v1/auth/me", headers=user_headers)
    assert old_token.status_code == 403
    assert error_code(old_token) == "user_inactive"


def test_delete_user_refuses_when_user_created_records(client, db) -> None:
    shop = _shop(client, db)
    stock = shop.shop_with_stock()
    owner = shop.new_user(role="salesman", name="Layer Owner")
    # The admin is granting the Stock menu to a salesman so he can create stock layers
    client.put(
        f"/api/v1/users/{owner['id']}/menus",
        json={"menu_ids": [
            MENU_ID_BY_NAME["Stock"], MENU_ID_BY_NAME["Sales invoices"], MENU_ID_BY_NAME["Payments"],
            MENU_ID_BY_NAME["Returns"], MENU_ID_BY_NAME["Customers"], MENU_ID_BY_NAME["Dashboard"],
        ]},
        headers=shop.headers,
    )
    owner_headers = {"Authorization": f"Bearer {shop.token_for(owner['email'])}"}

    response = client.post(
        "/api/v1/stock/layers",
        json={"product_id": stock["product"]["id"], "purchase_unit_cost": "10.00", "quantity": "2", "stock_date": "2026-01-02"},
        headers=owner_headers,
    )
    assert response.status_code == 201, response.text
    assert response.json()["created_by"] == owner["id"]

    blocked = client.delete(f"/api/v1/users/{owner['id']}", headers=shop.headers)
    assert blocked.status_code == 409
    assert error_code(blocked) == "user_has_records"
    # With records present, delete is refused but the user can be deactivated
    assert client.patch(f"/api/v1/users/{owner['id']}/status", json={"status": "inactive"}, headers=shop.headers).status_code == 200


def test_delete_user_removes_user_without_records(client, db) -> None:
    shop = _shop(client, db)
    spare = shop.new_user(role="manager", name="Temp Manager")
    assert client.delete(f"/api/v1/users/{spare['id']}", headers=shop.headers).status_code == 204
    assert client.get(f"/api/v1/users/{spare['id']}", headers=shop.headers).status_code == 404


def test_other_tenants_users_are_not_visible(client, db) -> None:
    first = _shop(client, db)
    second = Shop.new(client)
    outsider = second.new_user(role="manager")

    for response in (
        client.get(f"/api/v1/users/{outsider['id']}", headers=first.headers),
        client.patch(f"/api/v1/users/{outsider['id']}", json={"name": "Hacked"}, headers=first.headers),
        client.delete(f"/api/v1/users/{outsider['id']}", headers=first.headers),
    ):
        assert response.status_code == 404
        assert error_code(response) == "not_found"

    listed = client.get(f"/api/v1/users?search={outsider['email'][:8]}", headers=first.headers).json()
    assert listed["items"] == []


# ---------- Menu permissions ----------


def test_menu_permissions_are_admin_only(client, db) -> None:
    shop = _shop(client, db)
    manager = shop.new_user(role="manager")
    manager_headers = {"Authorization": f"Bearer {shop.token_for(manager['email'])}"}

    for response in (
        client.get("/api/v1/menus", headers=manager_headers),
        client.get(f"/api/v1/users/{manager['id']}/menus", headers=manager_headers),
        client.put(f"/api/v1/users/{manager['id']}/menus", json={"menu_ids": [1]}, headers=manager_headers),
        client.get("/api/v1/role-default-menus/manager", headers=manager_headers),
        client.get("/api/v1/users", headers=manager_headers),
    ):
        assert response.status_code == 403
        assert error_code(response) == "admin_only"


def test_menu_tree_and_role_defaults(client, db) -> None:
    shop = _shop(client, db)
    tree = client.get("/api/v1/menus", headers=shop.headers).json()
    products = next(node for node in tree if node["name"] == "Products")
    assert [child["name"] for child in products["children"]] == ["Categories", "Attributes"]
    assert len(tree) == 10  # 5 of the 15 menus are sub-menus

    defaults = client.get("/api/v1/role-default-menus/salesman", headers=shop.headers).json()
    assert defaults["role"] == "salesman"
    assert len(defaults["menus"]) == 5

    unknown = client.get("/api/v1/role-default-menus/cashier", headers=shop.headers)
    assert unknown.status_code == 422
    assert error_code(unknown) == "validation_error"


def test_replacing_user_menus_adds_parent_and_guards_api(client, db) -> None:
    shop = _shop(client, db)
    salesman = shop.new_user(role="salesman")
    salesman_headers = {"Authorization": f"Bearer {shop.token_for(salesman['email'])}"}

    denied = client.get("/api/v1/categories", headers=salesman_headers)
    assert denied.status_code == 403
    assert error_code(denied) == "menu_access_denied"

    # Giving the Categories (sub-menu) also adds Products (its parent) automatically
    replaced = client.put(
        f"/api/v1/users/{salesman['id']}/menus",
        json={"menu_ids": [MENU_ID_BY_NAME["Categories"], MENU_ID_BY_NAME["Products"]]},
        headers=shop.headers,
    )
    assert replaced.status_code == 200
    assert {menu["name"] for menu in replaced.json()["menus"]} == {"Products", "Categories"}

    assert client.get("/api/v1/categories", headers=salesman_headers).status_code == 200
    # Now the Payments menu is gone
    missing = client.get("/api/v1/payments", headers=salesman_headers)
    assert missing.status_code == 403
    assert error_code(missing) == "menu_access_denied"

    # Even sending only the sub-menu brings its parent along
    only_child = client.put(
        f"/api/v1/users/{salesman['id']}/menus",
        json={"menu_ids": [MENU_ID_BY_NAME["Attributes"]]},
        headers=shop.headers,
    )
    assert {menu["name"] for menu in only_child.json()["menus"]} == {"Products", "Attributes"}

    unknown = client.put(f"/api/v1/users/{salesman['id']}/menus", json={"menu_ids": [999]}, headers=shop.headers)
    assert unknown.status_code == 422
    assert error_code(unknown) == "menu_not_found"

    bad_body = client.put(f"/api/v1/users/{salesman['id']}/menus", json={}, headers=shop.headers)
    assert bad_body.status_code == 422

    # After the menu change, the sidebar (auth/me) changes too
    me = client.get("/api/v1/auth/me", headers=salesman_headers).json()
    assert {menu["name"] for menu in me["menus"]} == {"Products", "Attributes"}


def test_admin_always_has_access_even_without_menu_rows(client, db) -> None:
    shop = _shop(client, db)
    client.put(f"/api/v1/users/{shop.user['id']}/menus", json={"menu_ids": []}, headers=shop.headers)
    assert client.get("/api/v1/categories", headers=shop.headers).status_code == 200
    assert client.get("/api/v1/reports/sales", headers=shop.headers).status_code == 200
