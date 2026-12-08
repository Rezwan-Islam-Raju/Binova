"""পুরো অ্যাপের সেটিংস: .env / এনভায়রনমেন্ট ভেরিয়েবল থেকে পড়া হয়।"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ---------- অ্যাপ ----------
    APP_ENV: Literal["local", "staging", "production"] = "local"
    APP_NAME: str = "Stock-Bin API"
    APP_VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:3000"
    # "আজ" কোন তারিখ, তা এই টাইমজোনে (ইনভয়েস, রিপোর্ট)। কন্টেইনার UTC-তে চলে।
    APP_TIMEZONE: str = "Asia/Dhaka"

    # ---------- ডেটাবেস ----------
    DATABASE_URL: str

    # ---------- সিকিউরিটি ----------
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    OTP_EXPIRE_MINUTES: int = 10
    OTP_MAX_ATTEMPTS: int = 5

    # ---------- ইমেইল ----------
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    MAIL_FROM: str = "no-reply@stockbin.app"

    # ---------- আপলোড ----------
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 2

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"


@lru_cache
def get_settings() -> Settings:
    """একবারই পড়া হয়, তারপর সব জায়গায় একই অবজেক্ট।"""
    return Settings()


settings = get_settings()
