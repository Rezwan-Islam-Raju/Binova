"""অ্যাসিঙ্ক SQLAlchemy engine ও session."""

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

engine = create_async_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,  # বন্ধ হয়ে যাওয়া কানেকশন ব্যবহারের আগে ধরে ফেলে
)

SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autoflush=False,
    expire_on_commit=False,
)
