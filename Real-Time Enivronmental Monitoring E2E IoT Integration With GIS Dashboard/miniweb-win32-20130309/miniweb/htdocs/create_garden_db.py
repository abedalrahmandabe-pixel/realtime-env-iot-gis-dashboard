"""
Helper script to create the garden_db database and schema if missing.

Run with:
    py -3.11 create_garden_db.py

This assumes:
  - PostgreSQL is running on localhost:5432
  - You can connect to the default 'postgres' database as user 'postgres'
  - The password you use for that user is set below.
"""

import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from pathlib import Path

from config import get_db_config, PG_DATABASE as DB_NAME

# For creating DB we connect to 'postgres' first
def _admin_config():
    import os
    c = get_db_config().copy()
    c["database"] = "postgres"
    return c
SCHEMA_SQL_FILE = "setup_database_complete.sql"


def database_exists(conn, name: str) -> bool:
    cur = conn.cursor()
    cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (name,))
    exists = cur.fetchone() is not None
    cur.close()
    return exists


def main():
    # Avoid emojis here because this script may be run from a non-UTF8 console
    print("Creating database and schema if needed...")

    # Connect to default postgres database to manage other databases
    conn = psycopg2.connect(**_admin_config())
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)

    try:
        if database_exists(conn, DB_NAME):
            print(f"Database '{DB_NAME}' already exists.")
        else:
            print(f"Creating database '{DB_NAME}'...")
            cur = conn.cursor()
            cur.execute(f'CREATE DATABASE "{DB_NAME}";')
            cur.close()
            print(f"Database '{DB_NAME}' created.")
    finally:
        conn.close()

    # Now connect to garden_db and apply schema
    schema_path = Path(SCHEMA_SQL_FILE)
    if not schema_path.exists():
        print(f"⚠️ Schema file '{SCHEMA_SQL_FILE}' not found. Skipping schema setup.")
        return

    print(f"Applying schema from '{SCHEMA_SQL_FILE}'...")
    sql = schema_path.read_text(encoding="utf-8")

    db_config = get_db_config()
    db_conn = psycopg2.connect(**db_config)
    try:
        cur = db_conn.cursor()
        cur.execute(sql)
        db_conn.commit()
        cur.close()
        print("Schema applied successfully.")
    finally:
        db_conn.close()

    print("garden_db is ready.")


if __name__ == "__main__":
    main()

