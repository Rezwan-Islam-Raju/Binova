"""pytest setup: dedicated test schema, migrations, test client.

Important order: `DATABASE_URL` must be pointed at the test schema BEFORE any `app.*` import,
because `app/core/config.py` reads `.env` and builds settings once at import time.

Test schema: `test_binova` in the same PostgreSQL database (search_path), so real data is never touched.
All tables are emptied before each test function.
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

# ---------- Environment: before app imports ----------
os.environ.setdefault("TEST_DATABASE_URL", "postgresql+asyncpg://postgres:rezwan1122@localhost:5432/binova")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("APP_ENV", "local")
os.environ.setdefault("SMTP_HOST", "")  # OTP emails are not sent; they go to the log

# Uploaded test images go to a separate location, not the real `uploads/` folder
_UPLOAD_DIR = Path(__file__).resolve().parent / ".uploads"
os.environ.setdefault("UPLOAD_DIR", str(_UPLOAD_DIR))


def _with_search_path(url: str, schema: str, driver: str) -> str:
    """`search_path` to reach the test schema.

    asyncpg: SQLAlchemy 2.1 turns `server_settings` in the URL query into a tuple in
    `connect_args`, which asyncpg no longer understands (it wants a dict). So the async URL
    is left unchanged and the setting is passed via connect_args in `app/core/database.py`.
    psycopg: psycopg itself understands the `options=-csearch_path=...` query parameter.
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
    """Before all tests: a clean test schema + Alembic migrations (head)."""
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
    """Each test runs with separate data: empty all tables first."""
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
    # Using `with` runs the lifespan, so BackgroundTasks actually execute in tests
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def db() -> Iterator[Session]:
    """Sync session for running SQL directly against the database (test fixtures/seeds)."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session

    sync_url = os.environ["TEST_DATABASE_URL"].replace("postgresql+asyncpg://", "postgresql+psycopg://")
    engine = create_engine(_with_search_path(sync_url, TEST_SCHEMA, "psycopg"))
    with Session(engine) as session:
        yield session
    engine.dispose()
