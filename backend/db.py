"""
db.py
-----
Tiny MySQL connection helper used by every route module.

Uses mysql-connector-python (pure Python + MySQL, no ORM/framework).
Install with:  pip install mysql-connector-python
"""

import mysql.connector
from mysql.connector import pooling

import config

_pool = None


def _get_pool():
    """Lazily create a small connection pool on first use."""
    global _pool
    if _pool is None:
        _pool = pooling.MySQLConnectionPool(
            pool_name="mics_pool",
            pool_size=5,
            host=config.DB_HOST,
            port=config.DB_PORT,
            user=config.DB_USER,
            password=config.DB_PASSWORD,
            database=config.DB_NAME,
            autocommit=False,
        )
    return _pool


def get_connection():
    """Return a pooled MySQL connection. Caller is responsible for
    closing it (use the `db_cursor` context manager below instead
    whenever possible)."""
    return _get_pool().get_connection()


class db_cursor:
    """
    Context manager that hands back a dictionary cursor and commits /
    rolls back automatically.

    Usage:
        with db_cursor() as cur:
            cur.execute("SELECT * FROM products WHERE product_id=%s", (pid,))
            row = cur.fetchone()
    """

    def __init__(self, commit=False):
        self.commit = commit
        self.conn = None
        self.cur = None

    def __enter__(self):
        self.conn = get_connection()
        self.cur = self.conn.cursor(dictionary=True)
        return self.cur

    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            if exc_type is None and self.commit:
                self.conn.commit()
            else:
                self.conn.rollback()
        finally:
            self.cur.close()
            self.conn.close()
        return False  # never swallow exceptions
