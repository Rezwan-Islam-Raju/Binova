"""FastAPI অ্যাপের শুরু।"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import DbSession
from app.api.v1.router import api_router
from app.core.config import settings
from app.core.database import engine
from app.core.errors import register_error_handlers
from app.schemas.common import HealthResponse

API_DESCRIPTION = """
Stock-Bin: মাল্টি-টেন্যান্ট ইনভেন্টরি, সেলস ও FIFO স্টক।

**লগইন:** `POST /api/v1/auth/login` → `access_token`। এরপর প্রতিটা রিকোয়েস্টে `Authorization: Bearer <token>`।
উপরের **Authorize** বাটনে টোকেন দিলে Swagger থেকেই চালানো যাবে।

**মাল্টি-টেন্যান্ট:** বিজনেস (tenant) সবসময় টোকেন থেকে আসে, বডিতে কখনো নয়।
অন্য বিজনেসের রেকর্ড চাইলে 404; বডিতে অন্য বিজনেসের id দিলে 422 `invalid_reference`।

**অ্যাক্সেস:** Admin সব পারে। অন্যরা শুধু নিজের মেনুর API; মেনু না থাকলে 403 `menu_access_denied`; Admin-only API-তে 403 `admin_only`।

**এরর ফরম্যাট (সব জায়গায় একই):**
```json
{"error": {"code": "insufficient_stock", "message": "…", "details": {}}}
```
400 ভুল OTP বা পাসওয়ার্ড · 401 লগইন নেই/মেয়াদ শেষ · 403 অনুমতি নেই · 404 পাওয়া যায়নি · 409 নিয়ম ভাঙা (ডুপ্লিকেট, স্টক কম, Completed) ·
422 ইনপুট ভুল (`validation_error`, `details` = `[{field, message}]`) · 429 বেশি চেষ্টা।

**টাকা:** সব টাকা স্ট্রিং, ২ দশমিক (`"1250.00"`); পরিমাণও স্ট্রিং (৩ দশমিক পর্যন্ত)। হিসাব সবসময় ব্যাকএন্ডে।

**তারিখ:** `YYYY-MM-DD`, "আজ" = Asia/Dhaka। রিপোর্টে `period` বা `from` + `to`।

**লিস্ট:** `page` (১ থেকে), `per_page` (সর্বোচ্চ ১০০), `search`; উত্তরে `items` ও `meta`।
"""


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    try:
        yield
    finally:
        await engine.dispose()


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=API_DESCRIPTION,
        lifespan=lifespan,
        # Production-এ Swagger ও স্পেক বন্ধ (ফ্রন্টএন্ড docs/openapi.json ব্যবহার করবে)
        openapi_url=None if settings.is_production else "/openapi.json",
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None if settings.is_production else "/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_error_handlers(app)
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    # আপলোড করা লোগো ও ইমেজ: /uploads/<folder>/<file>
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

    @app.get("/health", response_model=HealthResponse, tags=["System"])
    async def health(db: DbSession, response: Response) -> HealthResponse:
        """সার্ভার ও ডেটাবেস চালু আছে কি না (Docker healthcheck)।"""
        try:
            await db.execute(text("SELECT 1"))
            database = "ok"
        except SQLAlchemyError:
            database = "unavailable"
            response.status_code = 503
        return HealthResponse(
            status="ok" if database == "ok" else "degraded",
            app=settings.APP_NAME,
            version=settings.APP_VERSION,
            environment=settings.APP_ENV,
            database=database,
        )

    return app


app = create_app()
