from sqlalchemy.engine import make_url

url = make_url("postgresql+asyncpg://postgres:x@localhost:5432/binova?server_settings=search_path%3Dtest_binova")
print(dict(url.query))
print(url.query.get("server_settings"))

import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

engine = create_async_engine("postgresql+asyncpg://postgres:rezwan1122@localhost:5432/binova?server_settings=search_path%3Dpg_catalog")


async def main():
    async with engine.connect() as conn:
        print((await conn.execute(text("select current_schema()"))).scalar())
    await engine.dispose()


asyncio.run(main())
