"""অ্যাসিঙ্ক SQLAlchemy engine ও session."""

import os

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

connect_args: dict = {}
if os.getenv("TEST_SCHEMA"):
    # টেস্ট: একই ডেটাবেসে আলাদা schema-তে (search_path)। asyncpg শুধু dict নেয়।
    connect_args["server_settings"] = {"search_path": os.environ["TEST_SCHEMA"]}

engine = create_async_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,  # বন্ধ হয়ে যাওয়া কানেকশন ব্যবহারের আগে ধরে ফেলে
    connect_args=connect_args,
)

SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autoflush=False,
    expire_on_commit=False,
)
