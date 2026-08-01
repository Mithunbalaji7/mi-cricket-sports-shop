"""
routes/checkout.py
-------------------
Order Summary -> Shipping Address -> Dummy Payment (UPI / CARD / COD)
-> Order creation. No real payment gateway is contacted; UPI/CARD are
simulated as always successful (this is explicitly a dummy full-stack
demo, as requested).
"""

import config
import security
from db import db_cursor
from errors import ApiError
from routes import cart as cart_routes

VALID_PAYMENT_METHODS = {"UPI", "CARD", "COD"}


def _apply_coupon(subtotal, coupon_code):
    if not coupon_code:
        return 0.0, None
    with db_cursor() as cur:
        cur.execute(
            "SELECT * FROM coupons WHERE code=%s AND active=1",
            (coupon_code.strip().upper(),),
        )
        coupon = cur.fetchone()
    if not coupon:
        raise ApiError("Invalid or expired coupon code.", 400)
    if subtotal < float(coupon["min_order_amount"]):
        raise ApiError(
            f"Coupon requires a minimum order of ₹{coupon['min_order_amount']}.", 400
        )
    discount = round(subtotal * coupon["discount_percent"] / 100, 2)
    return discount, coupon["code"]


def order_summary(user, guest_id, coupon_code=None):
    """Used by the Checkout page to show subtotal / discount / shipping / total
    before placing the order."""
    cart_data = cart_routes.get_cart(user, guest_id)
    subtotal = cart_data["subtotal"]
    if subtotal <= 0:
        raise ApiError("Your cart is empty.", 400)

    discount, applied_code = _apply_coupon(subtotal, coupon_code)
    shipping_fee = 0.0 if subtotal >= config.FREE_SHIPPING_THRESHOLD else config.STANDARD_SHIPPING_FEE
    total = round(subtotal - discount + shipping_fee, 2)

    return {
        "items": cart_data["items"],
        "subtotal": subtotal,
        "discount": discount,
        "coupon_code": applied_code,
        "shipping_fee": shipping_fee,
        "total": total,
    }


def place_order(user, guest_id, data):
    if not user:
        raise ApiError("Please log in to place an order.", 401)

    payment_method = (data.get("payment_method") or "").upper()
    if payment_method not in VALID_PAYMENT_METHODS:
        raise ApiError("Choose a valid payment method (UPI, CARD or COD).")

    shipping_name = (data.get("shipping_name") or "").strip()
    shipping_phone = (data.get("shipping_phone") or "").strip()
    shipping_address = (data.get("shipping_address") or "").strip()
    shipping_city = (data.get("shipping_city") or "").strip()
    shipping_state = (data.get("shipping_state") or "").strip()
    shipping_pincode = (data.get("shipping_pincode") or "").strip()

    if not all([shipping_name, shipping_phone, shipping_address, shipping_city,
                shipping_state, shipping_pincode]):
        raise ApiError("Complete shipping address is required.")

    summary = order_summary(user, guest_id, data.get("coupon_code"))
    if not summary["items"]:
        raise ApiError("Your cart is empty.", 400)

    order_number = security.generate_order_number()
    payment_status = "PENDING" if payment_method == "COD" else "PAID"

    with db_cursor(commit=True) as cur:
        cur.execute(
            """INSERT INTO orders
               (order_number, user_id, subtotal, discount_amount, shipping_fee, total_amount,
                payment_method, payment_status, shipping_name, shipping_phone,
                shipping_address, shipping_city, shipping_state, shipping_pincode, coupon_code)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (order_number, user["user_id"], summary["subtotal"], summary["discount"],
             summary["shipping_fee"], summary["total"], payment_method, payment_status,
             shipping_name, shipping_phone, shipping_address, shipping_city,
             shipping_state, shipping_pincode, summary["coupon_code"]),
        )
        order_id = cur.lastrowid

        for item in summary["items"]:
            line_total = round(float(item["price"]) * item["quantity"], 2)
            cur.execute(
                """INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
                   VALUES (%s,%s,%s,%s,%s,%s)""",
                (order_id, item["product_id"], item["product_name"], item["price"],
                 item["quantity"], line_total),
            )
            cur.execute(
                "UPDATE products SET stock_qty = GREATEST(stock_qty - %s, 0) WHERE product_id=%s",
                (item["quantity"], item["product_id"]),
            )

        cur.execute(
            "INSERT INTO order_tracking (order_id, status, note) VALUES (%s,%s,%s)",
            (order_id, "PLACED", "Order placed successfully."),
        )
        # Clear the active cart (keep saved-for-later items)
        cur.execute("DELETE FROM cart WHERE user_id=%s AND saved_later=0", (user["user_id"],))

    return {
        "message": "Order placed successfully.",
        "order_id": order_id,
        "order_number": order_number,
        "total": summary["total"],
        "payment_method": payment_method,
        "payment_status": payment_status,
    }
