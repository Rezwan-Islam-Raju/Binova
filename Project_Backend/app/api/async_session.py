"""Adapt synchronous route/service logic to SQLAlchemy's async session bridge."""

from functools import wraps
from inspect import iscoroutinefunction, signature
from typing import Any, Callable

from fastapi.routing import APIRoute
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session


class AsyncSessionRoute(APIRoute):
    """Run database-backed synchronous route bodies through AsyncSession.run_sync."""

    def __init__(self, path: str, endpoint: Callable[..., Any], **kwargs: Any) -> None:
        if not iscoroutinefunction(endpoint) and "db" in signature(endpoint).parameters:
            endpoint = self._wrap_endpoint(endpoint)
        super().__init__(path, endpoint=endpoint, **kwargs)

    @staticmethod
    def _wrap_endpoint(endpoint: Callable[..., Any]) -> Callable[..., Any]:
        endpoint_signature = signature(endpoint)

        @wraps(endpoint)
        async def wrapped(*args: Any, **kwargs: Any) -> Any:
            bound = endpoint_signature.bind(*args, **kwargs)
            db = bound.arguments["db"]
            if not isinstance(db, AsyncSession):
                raise TypeError("Database-backed routes require an AsyncSession.")

            def invoke(sync_db: Session) -> Any:
                bound.arguments["db"] = sync_db
                return endpoint(*bound.args, **bound.kwargs)

            return await db.run_sync(invoke)

        return wrapped
