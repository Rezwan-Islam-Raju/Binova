import psycopg

conn = psycopg.connect("postgresql://postgres:rezwan1122@localhost:5432/postgres", autocommit=True)
rows = conn.execute("select datname from pg_database where datname like 'binova%'").fetchall()
print(rows)
