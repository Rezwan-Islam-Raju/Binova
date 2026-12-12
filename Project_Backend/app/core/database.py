"""Async SQLAlchemy engine and session."""

import os

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

connect_args: dict = {}
if os.getenv("TEST_SCHEMA"):
    # Tests: use a separate schema in the same database (search_path). asyncpg only accepts a dict.
    connect_args["server_settings"] = {"search_path": os.environ["TEST_SCHEMA"]}

engine = create_async_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,  # discard dead connections before reuse
    connect_args=connect_args,
)

SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autoflush=False,
    expire_on_commit=False,
)
