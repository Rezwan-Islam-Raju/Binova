import asyncio
from collections.abc import Callable
from inspect import iscoroutinefunction
from typing import Any

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.async_session import AsyncSessionRoute


class StubAsyncSession(AsyncSession):
    async def run_sync(self, fn: Callable[..., Any], *args: Any, **kwargs: Any) -> Any:
        return fn("sync-session", *args, **kwargs)


def test_route_runs_database_handler_through_async_session() -> None:
    def endpoint(db: object, item_id: int) -> tuple[object, int]:
        return db, item_id

    route = AsyncSessionRoute("/items/{item_id}", endpoint, methods=["GET"])

    assert iscoroutinefunction(route.endpoint)
    result = asyncio.run(route.endpoint(db=StubAsyncSession(), item_id=7))

    assert result == ("sync-session", 7)


def test_route_rejects_non_async_session() -> None:
    def endpoint(db: object) -> object:
        return db

    route = AsyncSessionRoute("/items", endpoint, methods=["GET"])

    with pytest.raises(TypeError, match="require an AsyncSession"):
        asyncio.run(route.endpoint(db=object()))
