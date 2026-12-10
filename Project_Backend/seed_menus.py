import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from app.core.config import settings
url = getattr(settings, "DATABASE_URL", getattr(settings, "database_url", None))
async def run():
    engine = create_async_engine(url)
    async with engine.begin() as db:
        await db.execute(text("TRUNCATE TABLE user_menus, role_default_menus, menus RESTART IDENTITY CASCADE"))
        await db.execute(text("""
            INSERT INTO menus (id, name, parent_id, position) OVERRIDING SYSTEM VALUE VALUES
            (1,'Dashboard',NULL,1),(2,'Products',NULL,2),(3,'Categories',2,1),(4,'Attributes',2,2),
            (5,'Stock',NULL,3),(6,'Sales invoices',NULL,4),(7,'Payments',6,1),(8,'Returns',6,2),
            (9,'Wastage',5,1),(10,'Customers',NULL,5),(11,'Expenses',NULL,6),(12,'Reports',NULL,7),
            (13,'Users',NULL,8),(14,'Payment methods',NULL,9),(15,'Business settings',NULL,10)
        """))
        await db.execute(text("SELECT setval(pg_get_serial_sequence('menus', 'id'), 15)"))
        await db.execute(text("INSERT INTO role_default_menus (role, menu_id) SELECT 'admin', id FROM menus"))
        await db.execute(text("INSERT INTO role_default_menus (role, menu_id) SELECT 'manager', id FROM menus WHERE id BETWEEN 1 AND 12"))
        await db.execute(text("INSERT INTO role_default_menus (role, menu_id) SELECT 'salesman', id FROM menus WHERE id IN (1,6,7,8,10)"))
        res = await db.execute(text("SELECT role, COUNT(*) FROM role_default_menus GROUP BY role"))
        print("SUCCESS:", res.fetchall())
    await engine.dispose()
asyncio.run(run())
