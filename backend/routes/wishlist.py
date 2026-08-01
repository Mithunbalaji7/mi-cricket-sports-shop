"""
routes/wishlist.py
-------------------
Add / remove / list / move-to-cart. Wishlist requires login (kept
simple and realistic -- most real stores require an account for this).
"""

from db import db_cursor
from errors import ApiError
from routes import cart as cart_routes


def _require_user(user):
    if not user:
        raise ApiError("Please log in to use your wishlist.", 401)


def get_wishlist(user):
    _require_user(user)
    with db_cursor() as cur:
        cur.execute(
            """SELECT w.wishlist_id, p.product_id, p.product_name, p.price, p.mrp,
                      p.image_file, p.stock_qty, p.rating_avg
               FROM wishlist w JOIN products p ON p.product_id = w.product_id
               WHERE w.user_id=%s ORDER BY w.added_at DESC""",
            (user["user_id"],),
        )
        return {"items": cur.fetchall()}


def add_to_wishlist(user, product_id):
    _require_user(user)
    with db_cursor(commit=True) as cur:
        cur.execute(
            "INSERT IGNORE INTO wishlist (user_id, product_id) VALUES (%s,%s)",
            (user["user_id"], product_id),
        )
    return {"message": "Added to wishlist."}


def remove_from_wishlist(user, product_id):
    _require_user(user)
    with db_cursor(commit=True) as cur:
        cur.execute(
            "DELETE FROM wishlist WHERE user_id=%s AND product_id=%s",
            (user["user_id"], product_id),
        )
    return {"message": "Removed from wishlist."}


def move_to_cart(user, product_id):
    _require_user(user)
    cart_routes.add_to_cart(user, None, product_id, 1)
    remove_from_wishlist(user, product_id)
    return {"message": "Moved to cart."}
