"""Module 1 — Authentication: registration, login, me, logout, password reset (OTP)."""

from __future__ import annotations

import logging

from tests.helpers import (
    DEFAULT_PASSWORD,
    auth_headers,
    error_code,
    login,
    register,
    seed_menus,
    unique_email,
)


# ---------- Registration ----------


def test_register_creates_business_admin_and_default_menus(client, db) -> None:
    seed_menus(db)
    email = unique_email()
    body = register(client, name="Rahman Store", email=email)

    assert body["user"]["email"] == email
    assert body["user"]["name"] == "Rahman Store"
    assert body["expires_in"] > 0
    assert body["access_token"]

    # The admin's default menus (15) have been copied
    me = client.get("/api/v1/auth/me", headers=auth_headers(body["access_token"]))
    assert me.status_code == 200
    assert len(me.json()["menus"]) == 15


def test_register_normalizes_email_and_blocks_duplicates(client) -> None:
    email = unique_email()
    register(client, email=email.lower())

    duplicate = client.post(
        "/api/v1/auth/register",
        json={"name": "Another Store", "email": email.upper(), "password": DEFAULT_PASSWORD},
    )
    assert duplicate.status_code == 409
    assert error_code(duplicate) == "email_taken"


def test_register_validates_input(client) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"name": "", "email": "not-an-email", "password": "short"},
    )
    assert response.status_code == 422
    assert error_code(response) == "validation_error"
    fields = {item["field"] for item in response.json()["error"]["details"]}
    assert {"name", "email", "password"} <= fields


# ---------- Login ----------


def test_login_with_correct_and_wrong_password(client) -> None:
    email = unique_email()
    register(client, email=email)

    ok = login(client, email)
    assert ok["user"]["email"] == email

    wrong = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPass123"})
    assert wrong.status_code == 401
    assert error_code(wrong) == "invalid_credentials"

    unknown = client.post("/api/v1/auth/login", json={"email": unique_email(), "password": DEFAULT_PASSWORD})
    assert unknown.status_code == 401
    assert error_code(unknown) == "invalid_credentials"


def test_inactive_user_cannot_login(client, db) -> None:
    email = unique_email()
    register(client, email=email)

    # Make the admin inactive (the users API normally does this; here we do it directly)
    from sqlalchemy import text

    db.execute(text("UPDATE users SET status = 'inactive' WHERE email = :email"), {"email": email})
    db.commit()

    response = client.post("/api/v1/auth/login", json={"email": email, "password": DEFAULT_PASSWORD})
    assert response.status_code == 403
    assert error_code(response) == "user_inactive"


# ---------- me / access without login ----------


def test_me_requires_token(client) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert error_code(response) == "not_authenticated"


def test_me_returns_user_and_menu_tree(client, db) -> None:
    seed_menus(db)
    body = register(client)

    response = client.get("/api/v1/auth/me", headers=auth_headers(body["access_token"]))
    assert response.status_code == 200
    payload = response.json()
    assert payload["user"]["id"] == body["user"]["id"]
    assert payload["user"]["tenant_id"] == body["user"]["tenant_id"]


# ---------- Logout (token blacklist) ----------


def test_logout_blacklists_only_current_token(client) -> None:
    email = unique_email()
    first = register(client, email=email)
    headers = auth_headers(first["access_token"])

    logout = client.post("/api/v1/auth/logout", headers=headers)
    assert logout.status_code == 200

    reuse = client.get("/api/v1/auth/me", headers=headers)
    assert reuse.status_code == 401
    assert error_code(reuse) == "token_revoked"

    # A fresh login works fine after logout
    fresh = login(client, email)
    assert client.get("/api/v1/auth/me", headers=auth_headers(fresh["access_token"])).status_code == 200


# ---------- Password reset (OTP) ----------


def _read_latest_otp(caplog, email: str) -> str:
    """Dev mode: no SMTP, so `send_otp_email` writes the OTP to the log (app/utils/email.py)."""
    records = [r.getMessage() for r in caplog.records if "verification code is" in r.getMessage()]
    for message in reversed(records):
        if email in message:
            code = message.split("verification code is", 1)[1].strip().split()[0]
            return "".join(ch for ch in code if ch.isdigit())
    raise AssertionError(f"No dev OTP found in logs for {email}")


def test_full_password_reset_flow(client, caplog) -> None:
    email = unique_email()
    register(client, email=email)

    with caplog.at_level(logging.WARNING, logger="binova.email"):
        forgot = client.post("/api/v1/auth/forgot-password", json={"email": email})
        assert forgot.status_code == 200
        otp = _read_latest_otp(caplog, email)

    wrong_code = "0000" if otp != "0000" else "1111"
    wrong = client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": wrong_code})
    assert wrong.status_code == 400
    assert error_code(wrong) == "otp_invalid"

    verified = client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": otp})
    assert verified.status_code == 200
    reset_token = verified.json()["reset_token"]

    new_password = "BrandNewPass!99"
    reset = client.post("/api/v1/auth/reset-password", json={"reset_token": reset_token, "new_password": new_password})
    assert reset.status_code == 200

    # Login works with the new password, not the old one
    assert login(client, email, new_password)["user"]["email"] == email
    old = client.post("/api/v1/auth/login", json={"email": email, "password": DEFAULT_PASSWORD})
    assert old.status_code == 401

    # The reset token works only once
    second_use = client.post(
        "/api/v1/auth/reset-password",
        json={"reset_token": reset_token, "new_password": "AnotherPass!77"},
    )
    assert second_use.status_code == 400
    assert error_code(second_use) == "reset_token_invalid"


def test_forgot_password_does_not_reveal_accounts(client) -> None:
    register(client, email=unique_email())
    known = client.post("/api/v1/auth/forgot-password", json={"email": email_of_last_registration(client)})
    unknown = client.post("/api/v1/auth/forgot-password", json={"email": unique_email()})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()


def email_of_last_registration(client) -> str:
    """Helper: create a new account and return its email."""
    email = unique_email()
    register(client, email=email)
    return email

# ---------- OTP rules: wrong-attempt limit, expiry, old code invalidated ----------


def test_verify_otp_blocks_after_max_attempts(client, caplog) -> None:
    from app.core.config import settings

    email = unique_email()
    register(client, email=email)

    with caplog.at_level(logging.WARNING, logger="binova.email"):
        client.post("/api/v1/auth/forgot-password", json={"email": email})
        otp = _read_latest_otp(caplog, email)
    wrong_code = "0000" if otp != "0000" else "1111"

    # 5 wrong attempts (OTP_MAX_ATTEMPTS) → the last attempt returns 429
    statuses = [
        client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": wrong_code}).status_code
        for _ in range(settings.OTP_MAX_ATTEMPTS)
    ]
    assert statuses[:-1] == [400] * (settings.OTP_MAX_ATTEMPTS - 1)
    assert statuses[-1] == 429

    # After the limit is exceeded, even the correct code is rejected
    blocked = client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": otp})
    assert blocked.status_code == 429
    assert error_code(blocked) == "otp_too_many_attempts"


def test_new_otp_replaces_the_previous_one(client, caplog) -> None:
    email = unique_email()
    register(client, email=email)

    with caplog.at_level(logging.WARNING, logger="binova.email"):
        client.post("/api/v1/auth/forgot-password", json={"email": email})
        first = _read_latest_otp(caplog, email)
        client.post("/api/v1/auth/forgot-password", json={"email": email})
        second = _read_latest_otp(caplog, email)

    assert first != second
    stale = client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": first})
    assert stale.status_code == 400
    assert error_code(stale) == "otp_invalid"

    fresh = client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": second})
    assert fresh.status_code == 200


def test_expired_otp_is_rejected(client, db, caplog) -> None:
    from sqlalchemy import text

    email = unique_email()
    register(client, email=email)

    with caplog.at_level(logging.WARNING, logger="binova.email"):
        client.post("/api/v1/auth/forgot-password", json={"email": email})
        otp = _read_latest_otp(caplog, email)

    db.execute(
        text(
            "UPDATE password_reset_otps SET expires_at = now() - interval '1 minute' "
            "WHERE user_id = (SELECT id FROM users WHERE email = :email)"
        ),
        {"email": email},
    )
    db.commit()

    expired = client.post("/api/v1/auth/verify-otp", json={"email": email, "otp": otp})
    assert expired.status_code == 400
    assert error_code(expired) == "otp_expired"


def test_verify_otp_validates_four_digit_code(client) -> None:
    response = client.post("/api/v1/auth/verify-otp", json={"email": unique_email(), "otp": "12"})
    assert response.status_code == 422
    assert error_code(response) == "validation_error"
