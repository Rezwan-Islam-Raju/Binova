"""FastAPI app entrypoint."""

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
Binova: multi-tenant inventory, sales and FIFO stock.

**Login:** `POST /api/v1/auth/login` → `access_token`. Then send `Authorization: Bearer <token>` on every request.
Use the **Authorize** button above to paste the token and call endpoints directly from Swagger.

**Multi-tenant:** the business (tenant) always comes from the token, never from the request body.
Requesting another business's records returns 404; sending another business's id in the body returns 422 `invalid_reference`.

**Access:** Admin can do everything. Other roles only reach APIs under their own menus; no menu → 403 `menu_access_denied`; Admin-only APIs → 403 `admin_only`.

**Error format (same everywhere):**
```json
{"error": {"code": "insufficient_stock", "message": "…", "details": {}}}
```
400 wrong OTP or password · 401 not logged in / expired · 403 no permission · 404 not found · 409 rule violation (duplicate, low stock, Completed) ·
422 invalid input (`validation_error`, `details` = `[{field, message}]`) · 429 too many attempts.

**Money:** all amounts are strings with 2 decimals (`"1250.00"`); quantities are strings too (up to 3 decimals). All math happens on the backend.

**Dates:** `YYYY-MM-DD`, "today" = Asia/Dhaka. Reports take `period` or `from` + `to`.

**Lists:** `page` (from 1), `per_page` (max 100), `search`; responses contain `items` and `meta`.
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
        # Disable Swagger & spec in production (frontend will use docs/openapi.json)
        openapi_url=None if settings.is_production else "/openapi.json",
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None if settings.is_production else "/redoc",
    )

    orgins =[
        "http.//localhost:3000",
        "http.//127.0.0.1:3000",
    ]


    app.add_middleware(
        CORSMiddleware,
        allow_origins=orgins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_error_handlers(app)
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    # Uploaded logos & images: /uploads/<folder>/<file>
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

    @app.get("/health", response_model=HealthResponse, tags=["System"])
    async def health(db: DbSession, response: Response) -> HealthResponse:
        """Check whether the server and database are up (Docker healthcheck)."""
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
