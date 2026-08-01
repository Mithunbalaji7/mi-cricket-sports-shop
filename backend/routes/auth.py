"""
routes/auth.py
---------------
Login / Register / Forgot Password / Logout / Profile management.
Pure Python + MySQL, no framework.
"""

import datetime
import re

import security
import session_manager
from db import db_cursor
from errors import ApiError

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def register(data):
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    password = data.get("password") or ""

    if not first_name or not email or not password:
        raise ApiError("First name, email and password are required.")
    if not EMAIL_RE.match(email):
        raise ApiError("Please enter a valid email address.")
    if len(password) < 6:
        raise ApiError("Password must be at least 6 characters long.")

    with db_cursor() as cur:
        cur.execute("SELECT user_id FROM users WHERE email=%s", (email,))
        if cur.fetchone():
            raise ApiError("An account with this email already exists.", 409)

    password_hash = security.hash_password(password)
    with db_cursor(commit=True) as cur:
        cur.execute(
            """INSERT INTO users (first_name, last_name, email, phone, password_hash)
               VALUES (%s, %s, %s, %s, %s)""",
            (first_name, last_name, email, phone, password_hash),
        )
        user_id = cur.lastrowid

    token = session_manager.create_session(user_id=user_id)
    return {"message": "Registration successful.", "session_token": token,
            "user": {"user_id": user_id, "first_name": first_name, "email": email}}


def login(data):
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    if not email or not password:
        raise ApiError("Email and password are required.")

    with db_cursor() as cur:
        cur.execute("SELECT * FROM users WHERE email=%s", (email,))
        user = cur.fetchone()

    if not user or not security.verify_password(password, user["password_hash"]):
        raise ApiError("Invalid email or password.", 401)

    token = session_manager.create_session(user_id=user["user_id"])
    return {
        "message": "Login successful.",
        "session_token": token,
        "user": {
            "user_id": user["user_id"],
            "first_name": user["first_name"],
            "last_name": user["last_name"],
            "email": user["email"],
        },
    }


def logout(cookies):
    token = cookies.get("mics_session")
    session_manager.destroy_session(token)
    return {"message": "Logged out."}


def forgot_password(data):
    """Dummy flow: generates a reset token and returns it directly in
    the API response (in a real system this would be emailed)."""
    email = (data.get("email") or "").strip().lower()
    if not email:
        raise ApiError("Email is required.")

    with db_cursor() as cur:
        cur.execute("SELECT user_id FROM users WHERE email=%s", (email,))
        user = cur.fetchone()
    if not user:
        # Don't reveal whether the email exists.
        return {"message": "If that email exists, a reset link/token has been generated."}

    token = security.generate_token(16)
    expiry = datetime.datetime.now() + datetime.timedelta(minutes=30)
    with db_cursor(commit=True) as cur:
        cur.execute(
            "UPDATE users SET reset_token=%s, reset_expiry=%s WHERE user_id=%s",
            (token, expiry, user["user_id"]),
        )
    return {
        "message": "Dummy reset token generated (would normally be emailed).",
        "reset_token": token,
    }


def reset_password(data):
    token = data.get("reset_token")
    new_password = data.get("new_password") or ""
    if not token or not new_password:
        raise ApiError("Reset token and new password are required.")
    if len(new_password) < 6:
        raise ApiError("Password must be at least 6 characters long.")

    with db_cursor() as cur:
        cur.execute(
            "SELECT user_id FROM users WHERE reset_token=%s AND reset_expiry > NOW()",
            (token,),
        )
        user = cur.fetchone()
    if not user:
        raise ApiError("Reset token is invalid or has expired.", 400)

    password_hash = security.hash_password(new_password)
    with db_cursor(commit=True) as cur:
        cur.execute(
            """UPDATE users SET password_hash=%s, reset_token=NULL, reset_expiry=NULL
               WHERE user_id=%s""",
            (password_hash, user["user_id"]),
        )
    return {"message": "Password has been reset. You can now log in."}


def get_profile(user):
    if not user:
        raise ApiError("Not logged in.", 401)
    return {"user": user}


def update_profile(user, data):
    if not user:
        raise ApiError("Not logged in.", 401)
    fields = ["first_name", "last_name", "phone", "address_line", "city", "state", "pincode"]
    updates, params = [], []
    for f in fields:
        if f in data:
            updates.append(f"{f}=%s")
            params.append(data[f])
    if not updates:
        raise ApiError("No fields to update.")
    params.append(user["user_id"])
    with db_cursor(commit=True) as cur:
        cur.execute(f"UPDATE users SET {', '.join(updates)} WHERE user_id=%s", params)
    return {"message": "Profile updated."}


def change_password(user, data):
    if not user:
        raise ApiError("Not logged in.", 401)
    old_password = data.get("old_password") or ""
    new_password = data.get("new_password") or ""
    if len(new_password) < 6:
        raise ApiError("New password must be at least 6 characters long.")

    with db_cursor() as cur:
        cur.execute("SELECT password_hash FROM users WHERE user_id=%s", (user["user_id"],))
        row = cur.fetchone()
    if not row or not security.verify_password(old_password, row["password_hash"]):
        raise ApiError("Current password is incorrect.", 401)

    with db_cursor(commit=True) as cur:
        cur.execute(
            "UPDATE users SET password_hash=%s WHERE user_id=%s",
            (security.hash_password(new_password), user["user_id"]),
        )
    return {"message": "Password changed successfully."}
