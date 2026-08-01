"""
routes/cart.py
---------------
Add / remove / update quantity / save-for-later / cart summary.
Works for both logged-in users (user_id) and guests (guest_id cookie),
so the cart isn't lost just because someone hasn't registered yet.
"""

from db import db_cursor
from errors import ApiError


def _owner_clause(user, guest_id):
    if user:
        return "user_id=%s", (user["user_id"],)
    return "guest_id=%s", (guest_id,)


def get_cart(user, guest_id):
    clause, params = _owner_clause(user, guest_id)
    with db_cursor() as cur:
        cur.execute(
            f"""SELECT ci.cart_id, ci.quantity, ci.saved_later,
                       p.product_id, p.product_name, p.price, p.mrp, p.image_file, p.stock_qty
                FROM cart ci JOIN products p ON p.product_id = ci.product_id
                WHERE {clause} ORDER BY ci.added_at DESC""",
            params,
        )
        rows = cur.fetchall()

    active = [r for r in rows if not r["saved_later"]]
    saved = [r for r in rows if r["saved_later"]]
    subtotal = sum(float(r["price"]) * r["quantity"] for r in active)
    return {
        "items": active,
        "saved_for_later": saved,
        "subtotal": round(subtotal, 2),
        "item_count": sum(r["quantity"] for r in active),
    }


def add_to_cart(user, guest_id, product_id, quantity=1):
    quantity = max(int(quantity or 1), 1)
    clause, params = _owner_clause(user, guest_id)

    with db_cursor() as cur:
        cur.execute("SELECT stock_qty FROM products WHERE product_id=%s", (product_id,))
        product = cur.fetchone()
        if not product:
            raise ApiError("Product not found.", 404)

        cur.execute(
            f"SELECT cart_id, quantity FROM cart WHERE {clause} AND product_id=%s AND saved_later=0",
            params + (product_id,),
        )
        existing = cur.fetchone()

    with db_cursor(commit=True) as cur:
        if existing:
            new_qty = existing["quantity"] + quantity
            cur.execute("UPDATE cart SET quantity=%s WHERE cart_id=%s", (new_qty, existing["cart_id"]))
        else:
            if user:
                cur.execute(
                    "INSERT INTO cart (user_id, product_id, quantity) VALUES (%s,%s,%s)",
                    (user["user_id"], product_id, quantity),
                )
            else:
                cur.execute(
                    "INSERT INTO cart (guest_id, product_id, quantity) VALUES (%s,%s,%s)",
                    (guest_id, product_id, quantity),
                )
    return {"message": "Added to cart."}


def update_quantity(user, guest_id, cart_id, quantity):
    quantity = int(quantity)
    clause, params = _owner_clause(user, guest_id)
    if quantity <= 0:
        return remove_item(user, guest_id, cart_id)
    with db_cursor(commit=True) as cur:
        cur.execute(
            f"UPDATE cart SET quantity=%s WHERE cart_id=%s AND {clause}",
            (quantity, cart_id) + params,
        )
    return {"message": "Quantity updated."}


def remove_item(user, guest_id, cart_id):
    clause, params = _owner_clause(user, guest_id)
    with db_cursor(commit=True) as cur:
        cur.execute(f"DELETE FROM cart WHERE cart_id=%s AND {clause}", (cart_id,) + params)
    return {"message": "Item removed from cart."}


def save_for_later(user, guest_id, cart_id, saved=True):
    clause, params = _owner_clause(user, guest_id)
    with db_cursor(commit=True) as cur:
        cur.execute(
            f"UPDATE cart SET saved_later=%s WHERE cart_id=%s AND {clause}",
            (1 if saved else 0, cart_id) + params,
        )
    return {"message": "Cart updated."}


def merge_guest_cart_into_user(guest_id, user_id):
    """Called right after login/registration so items added as a guest
    aren't lost."""
    if not guest_id:
        return
    with db_cursor(commit=True) as cur:
        cur.execute("SELECT cart_id, product_id, quantity FROM cart WHERE guest_id=%s", (guest_id,))
        guest_items = cur.fetchall()
        for item in guest_items:
            cur.execute(
                "SELECT cart_id, quantity FROM cart WHERE user_id=%s AND product_id=%s AND saved_later=0",
                (user_id, item["product_id"]),
            )
            existing = cur.fetchone()
            if existing:
                cur.execute(
                    "UPDATE cart SET quantity=%s WHERE cart_id=%s",
                    (existing["quantity"] + item["quantity"], existing["cart_id"]),
                )
            else:
                cur.execute(
                    "UPDATE cart SET user_id=%s, guest_id=NULL WHERE cart_id=%s",
                    (user_id, item["cart_id"]),
                )
        cur.execute("DELETE FROM cart WHERE guest_id=%s", (guest_id,))
