"""
session_manager.py
-------------------
Very small hand-rolled session layer (no Flask-Login / Django auth).
A random token is generated on login, stored in the `sessions` table,
and sent back to the browser as an HttpOnly cookie. Every subsequent
request looks the token up in MySQL to resolve the current user/admin.
"""

import datetime

import config
import security
from db import db_cursor


def create_session(user_id=None, admin_id=None):
    token = security.generate_token()
    expires_at = datetime.datetime.now() + datetime.timedelta(
        hours=config.SESSION_LIFETIME_HOURS
    )
    with db_cursor(commit=True) as cur:
        cur.execute(
            """INSERT INTO sessions (session_token, user_id, admin_id, expires_at)
               VALUES (%s, %s, %s, %s)""",
            (token, user_id, admin_id, expires_at),
        )
    return token


def get_session(token):
    if not token:
        return None
    with db_cursor() as cur:
        cur.execute(
            "SELECT * FROM sessions WHERE session_token=%s AND expires_at > NOW()",
            (token,),
        )
        return cur.fetchone()


def destroy_session(token):
    if not token:
        return
    with db_cursor(commit=True) as cur:
        cur.execute("DELETE FROM sessions WHERE session_token=%s", (token,))


def current_user(cookies):
    """Resolve the logged-in customer (or None) from the request cookies."""
    token = cookies.get(config.SESSION_COOKIE_NAME)
    session = get_session(token)
    if session and session.get("user_id"):
        with db_cursor() as cur:
            cur.execute(
                "SELECT user_id, first_name, last_name, email, phone, "
                "address_line, city, state, pincode FROM users WHERE user_id=%s",
                (session["user_id"],),
            )
            return cur.fetchone()
    return None


def current_admin(cookies):
    token = cookies.get(config.SESSION_COOKIE_NAME)
    session = get_session(token)
    if session and session.get("admin_id"):
        with db_cursor() as cur:
            cur.execute(
                "SELECT admin_id, username FROM admins WHERE admin_id=%s",
                (session["admin_id"],),
            )
            return cur.fetchone()
    return None
