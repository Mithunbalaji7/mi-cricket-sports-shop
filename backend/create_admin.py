"""
create_admin.py
----------------
seed.sql inserts an admin row with a placeholder password hash
(since SQL alone can't run our pbkdf2 hashing). Run this once after
loading schema.sql + seed.sql to set a real, working admin password.

Usage:
    python create_admin.py                     # username=admin, password=Admin@123
    python create_admin.py myadmin MyP@ssw0rd   # custom username/password
"""

import sys

import security
from db import db_cursor


def main():
    username = sys.argv[1] if len(sys.argv) > 1 else "admin"
    password = sys.argv[2] if len(sys.argv) > 2 else "Admin@123"

    password_hash = security.hash_password(password)
    with db_cursor(commit=True) as cur:
        cur.execute("SELECT admin_id FROM admins WHERE username=%s", (username,))
        existing = cur.fetchone()
        if existing:
            cur.execute(
                "UPDATE admins SET password_hash=%s WHERE admin_id=%s",
                (password_hash, existing["admin_id"]),
            )
            print(f"Updated password for existing admin '{username}'.")
        else:
            cur.execute(
                "INSERT INTO admins (username, password_hash) VALUES (%s, %s)",
                (username, password_hash),
            )
            print(f"Created new admin '{username}'.")

    print(f"Login with username='{username}' password='{password}' at admin-login.html")


if __name__ == "__main__":
    main()
