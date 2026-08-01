"""
routes/orders.py
-----------------
Order History / Order Tracking (dummy) / Invoice for the logged-in
customer.
"""

from db import db_cursor
from errors import ApiError


def order_history(user):
    if not user:
        raise ApiError("Please log in to view your orders.", 401)
    with db_cursor() as cur:
        cur.execute(
            """SELECT order_id, order_number, total_amount, payment_method,
                      payment_status, order_status, created_at
               FROM orders WHERE user_id=%s ORDER BY created_at DESC""",
            (user["user_id"],),
        )
        return {"orders": cur.fetchall()}


def _get_owned_order(user, order_id):
    with db_cursor() as cur:
        cur.execute("SELECT * FROM orders WHERE order_id=%s AND user_id=%s",
                    (order_id, user["user_id"]))
        order = cur.fetchone()
    if not order:
        raise ApiError("Order not found.", 404)
    return order


def order_detail(user, order_id):
    if not user:
        raise ApiError("Please log in to view this order.", 401)
    order = _get_owned_order(user, order_id)
    with db_cursor() as cur:
        cur.execute("SELECT * FROM order_items WHERE order_id=%s", (order_id,))
        order["items"] = cur.fetchall()
    return {"order": order}


def track_order(user, order_id):
    if not user:
        raise ApiError("Please log in to track this order.", 401)
    _get_owned_order(user, order_id)
    with db_cursor() as cur:
        cur.execute(
            "SELECT status, note, updated_at FROM order_tracking WHERE order_id=%s ORDER BY updated_at ASC",
            (order_id,),
        )
        timeline = cur.fetchall()
    return {"timeline": timeline}


def invoice(user, order_id):
    if not user:
        raise ApiError("Please log in to view this invoice.", 401)
    order = _get_owned_order(user, order_id)
    with db_cursor() as cur:
        cur.execute("SELECT * FROM order_items WHERE order_id=%s", (order_id,))
        order["items"] = cur.fetchall()
    order["billed_to"] = {
        "name": order["shipping_name"],
        "phone": order["shipping_phone"],
        "address": order["shipping_address"],
        "city": order["shipping_city"],
        "state": order["shipping_state"],
        "pincode": order["shipping_pincode"],
    }
    return {"invoice": order}
