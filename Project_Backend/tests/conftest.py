"""pytest সেটআপ: আলাদা টেস্ট schema, migration, টেস্ট ক্লায়েন্ট।

গুরুত্বপূর্ণ ক্রম: `app.*` ইমপোর্ট হওয়ার আগেই `DATABASE_URL` টেস্ট schema-র দিকে ঘুরিয়ে দিতে হবে,
কারণ `app/core/config.py` ইমপোর্টের সময়ই `.env` পড়ে একবার settings বানায়।

টেস্ট schema: একই PostgreSQL ডেটাবেসে `test_binova` (search_path), তাই আসল ডেটা ছোঁয়া হয় না।
প্রতিটা টেস্ট ফাংশনের আগে সব টেবিল খালি হয়।
"""

import os
from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

BACKEND_ROOT = Path(__file__).resolve().parents[1]
TEST_SCHEMA = "test_binova"

# ---------- এনভায়রনমেন্ট: app ইমপোর্টের আগে ----------
os.environ.setdefault("TEST_DATABASE_URL", "postgresql+asyncpg://postgres:rezwan1122@localhost:5432/binova")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("APP_ENV", "local")
os.environ.setdefault("SMTP_HOST", "")  # OTP ইমেইল না পাঠিয়ে লগে যাবে

# আপলোড করা টেস্ট ছবি আসল `uploads/` ফোল্ডারে নয়, আলাদা জায়গায়
_UPLOAD_DIR = Path(__file__).resolve().parent / ".uploads"
os.environ.setdefault("UPLOAD_DIR", str(_UPLOAD_DIR))


def _with_search_path(url: str, schema: str, driver: str) -> str:
    """টেস্ট schema-তে যাওয়ার জন্য `search_path`।

    asyncpg: URL query-তে `server_settings` দিলে SQLAlchemy 2.1 তা টাপল করে `connect_args`-এ
    পাঠায়, যা asyncpg আর মানে না (dict চায়)। তাই async URL অপরিবর্তিত রেখে
    `app/core/database.py`-র connect_args-এ দিই।
    psycopg: psycopg নিজেই `options=-csearch_path=...` query প্যারামিটার চেনে।
    """
    if driver == "asyncpg":
        return url
    separator = "&" if "?" in url else "?"
    return f"{url}{separator}options=-csearch_path%3D{schema}"


def _psycopg_url(url: str) -> str:
    return url.replace("postgresql+asyncpg://", "postgresql://")


_RAW_URL = os.environ["TEST_DATABASE_URL"]
os.environ["TEST_SCHEMA"] = TEST_SCHEMA
os.environ["DATABASE_URL"] = _with_search_path(_RAW_URL, TEST_SCHEMA, "asyncpg")


def _run_sql(statement: str) -> None:
    with psycopg.connect(_psycopg_url(_RAW_URL), autocommit=True) as conn:
        conn.execute(statement)


def pytest_configure(config: pytest.Config) -> None:
    """সব টেস্টের আগে: পরিষ্কার টেস্ট schema + Alembic migration (head)।"""
    _run_sql(f"DROP SCHEMA IF EXISTS {TEST_SCHEMA} CASCADE")
    _run_sql(f"CREATE SCHEMA {TEST_SCHEMA}")

    from alembic import command
    from alembic.config import Config

    alembic_cfg = Config(str(BACKEND_ROOT / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))
    command.upgrade(alembic_cfg, "head")


def pytest_unconfigure(config: pytest.Config) -> None:
    _run_sql(f"DROP SCHEMA IF EXISTS {TEST_SCHEMA} CASCADE")


@pytest.fixture(scope="session")
def tables() -> list[str]:
    with psycopg.connect(_psycopg_url(_RAW_URL), autocommit=True) as conn:
        rows = conn.execute(
            "select tablename from pg_tables where schemaname = %s order by tablename", (TEST_SCHEMA,)
        ).fetchall()
    return [row[0] for row in rows]


@pytest.fixture(autouse=True)
def clean_database(tables: list[str]) -> Iterator[None]:
    """প্রতিটা টেস্ট আলাদা ডেটা নিয়ে চলে: আগে সব টেবিল খালি।"""
    if tables:
        joined = ", ".join(f'"{name}"' for name in tables)
        _run_sql(f"TRUNCATE {joined} RESTART IDENTITY CASCADE")
    yield


@pytest.fixture()
def app():
    from app.main import create_app

    return create_app()


@pytest.fixture()
def client(app) -> Iterator[TestClient]:
    # `with` দিলে lifespan চলার সঙ্গে সঙ্গে BackgroundTasks-ও টেস্টে সত্যিই চলে
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def db() -> Iterator[Session]:
    """সরাসরি ডেটাবেসে SQL চালানোর জন্য sync session (টেস্ট fixture/seed)।"""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session

    sync_url = os.environ["TEST_DATABASE_URL"].replace("postgresql+asyncpg://", "postgresql+psycopg://")
    engine = create_engine(_with_search_path(sync_url, TEST_SCHEMA, "psycopg"))
    with Session(engine) as session:
        yield session
    engine.dispose()
