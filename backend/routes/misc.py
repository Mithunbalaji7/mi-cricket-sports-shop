"""
routes/misc.py
---------------
Small standalone features: Newsletter subscription, Contact form
submission, Coupon code validation, Recently Viewed / Recommended.
"""

import re

from db import db_cursor
from errors import ApiError

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def subscribe_newsletter(data):
    email = (data.get("email") or "").strip().lower()
    if not EMAIL_RE.match(email):
        raise ApiError("Please enter a valid email address.")
    with db_cursor(commit=True) as cur:
        cur.execute("INSERT IGNORE INTO newsletter_subscribers (email) VALUES (%s)", (email,))
    return {"message": "Subscribed to the newsletter."}


def submit_contact(data):
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    message = (data.get("message") or "").strip()
    subject = (data.get("subject") or "").strip()
    if not name or not EMAIL_RE.match(email) or not message:
        raise ApiError("Name, a valid email and a message are required.")
    with db_cursor(commit=True) as cur:
        cur.execute(
            "INSERT INTO contact_messages (name, email, subject, message) VALUES (%s,%s,%s,%s)",
            (name, email, subject, message),
        )
    return {"message": "Thanks! Your message has been received."}


def validate_coupon(data):
    code = (data.get("code") or "").strip().upper()
    subtotal = float(data.get("subtotal") or 0)
    if not code:
        raise ApiError("Enter a coupon code.")
    with db_cursor() as cur:
        cur.execute("SELECT * FROM coupons WHERE code=%s AND active=1", (code,))
        coupon = cur.fetchone()
    if not coupon:
        raise ApiError("Invalid or expired coupon.", 404)
    if subtotal < float(coupon["min_order_amount"]):
        raise ApiError(f"Minimum order of ₹{coupon['min_order_amount']} required for this coupon.")
    discount = round(subtotal * coupon["discount_percent"] / 100, 2)
    return {"code": coupon["code"], "discount_percent": coupon["discount_percent"], "discount_amount": discount}


def recent_reviews(limit=6):
    """Used on the homepage 'Customer Reviews' section."""
    with db_cursor() as cur:
        cur.execute(
            """SELECT r.rating, r.title, r.comment, r.created_at,
                      u.first_name, p.product_name, p.product_id
               FROM reviews r
               JOIN users u ON u.user_id = r.user_id
               JOIN products p ON p.product_id = r.product_id
               ORDER BY r.created_at DESC LIMIT %s""",
            (limit,),
        )
        return {"reviews": cur.fetchall()}


def recommended_products(limit=8):
    """Simple 'recommended' feed: top-rated bestsellers/trending items."""
    with db_cursor() as cur:
        cur.execute(
            """SELECT * FROM products
               WHERE is_bestseller=1 OR is_trending=1
               ORDER BY rating_avg DESC LIMIT %s""",
            (limit,),
        )
        return {"products": cur.fetchall()}
