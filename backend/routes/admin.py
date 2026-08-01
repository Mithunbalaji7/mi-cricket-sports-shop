"""
routes/admin.py
----------------
Separate Admin Login + Dashboard + Manage Products/Users/Orders/Reviews
+ Upload Product Images + View Statistics + Search Orders.

Deliberately kept apart from the customer `users` table/session so an
admin token can never accidentally act as a shopper and vice-versa.
"""

import base64
import os
import uuid

import config
import security
import session_manager
from db import db_cursor
from errors import ApiError


def login(data):
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    with db_cursor() as cur:
        cur.execute("SELECT * FROM admins WHERE username=%s", (username,))
        admin = cur.fetchone()
    if not admin or not security.verify_password(password, admin["password_hash"]):
        raise ApiError("Invalid admin credentials.", 401)
    token = session_manager.create_session(admin_id=admin["admin_id"])
    return {"message": "Admin login successful.", "session_token": token,
            "admin": {"admin_id": admin["admin_id"], "username": admin["username"]}}


def _require_admin(admin):
    if not admin:
        raise ApiError("Admin login required.", 401)


def dashboard_stats(admin):
    _require_admin(admin)
    with db_cursor() as cur:
        cur.execute("SELECT COUNT(*) AS c FROM products")
        products = cur.fetchone()["c"]
        cur.execute("SELECT COUNT(*) AS c FROM users")
        users = cur.fetchone()["c"]
        cur.execute("SELECT COUNT(*) AS c FROM orders")
        orders = cur.fetchone()["c"]
        cur.execute("SELECT COALESCE(SUM(total_amount),0) AS s FROM orders WHERE payment_status='PAID'")
        revenue = cur.fetchone()["s"]
        cur.execute("SELECT COUNT(*) AS c FROM products WHERE stock_qty <= 5")
        low_stock = cur.fetchone()["c"]
        cur.execute(
            """SELECT order_id, order_number, total_amount, order_status, created_at
               FROM orders ORDER BY created_at DESC LIMIT 5"""
        )
        recent_orders = cur.fetchall()
    return {
        "total_products": products,
        "total_users": users,
        "total_orders": orders,
        "total_revenue": float(revenue),
        "low_stock_count": low_stock,
        "recent_orders": recent_orders,
    }


# ---------------------------- Products --------------------------------
def add_product(admin, data):
    _require_admin(admin)
    required = ["category_id", "product_name", "price", "mrp", "image_file"]
    for field in required:
        if not data.get(field):
            raise ApiError(f"'{field}' is required.")
    with db_cursor(commit=True) as cur:
        cur.execute(
            """INSERT INTO products
               (category_id, product_name, brand, description, price, mrp,
                discount_percent, image_file, stock_qty, is_featured, is_new_arrival,
                is_trending, is_bestseller)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (data["category_id"], data["product_name"], data.get("brand", ""),
             data.get("description", ""), data["price"], data["mrp"],
             data.get("discount_percent", 0), data["image_file"],
             data.get("stock_qty", 25), int(bool(data.get("is_featured"))),
             int(bool(data.get("is_new_arrival"))), int(bool(data.get("is_trending"))),
             int(bool(data.get("is_bestseller")))),
        )
        product_id = cur.lastrowid
    return {"message": "Product added.", "product_id": product_id}


def edit_product(admin, product_id, data):
    _require_admin(admin)
    fields = ["category_id", "product_name", "brand", "description", "price", "mrp",
              "discount_percent", "image_file", "stock_qty", "is_featured",
              "is_new_arrival", "is_trending", "is_bestseller"]
    updates, params = [], []
    for f in fields:
        if f in data:
            updates.append(f"{f}=%s")
            params.append(data[f])
    if not updates:
        raise ApiError("No fields to update.")
    params.append(product_id)
    with db_cursor(commit=True) as cur:
        cur.execute(f"UPDATE products SET {', '.join(updates)} WHERE product_id=%s", params)
    return {"message": "Product updated."}


def delete_product(admin, product_id):
    _require_admin(admin)
    with db_cursor(commit=True) as cur:
        cur.execute("DELETE FROM products WHERE product_id=%s", (product_id,))
    return {"message": "Product deleted."}


def upload_image(admin, data):
    """Accepts a base64-encoded image (data['image_base64'], data['filename'])
    and saves it under images/uploads/, returning the filename to store
    against a product. Kept dependency-free (no multipart parser)."""
    _require_admin(admin)
    b64 = data.get("image_base64")
    original_name = data.get("filename", "upload.jpg")
    if not b64:
        raise ApiError("No image data received.")

    ext = os.path.splitext(original_name)[1] or ".jpg"
    safe_name = f"{uuid.uuid4().hex}{ext}"
    os.makedirs(config.UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(config.UPLOAD_DIR, safe_name)

    try:
        if "," in b64:  # strip data:image/...;base64, prefix if present
            b64 = b64.split(",", 1)[1]
        with open(file_path, "wb") as f:
            f.write(base64.b64decode(b64))
    except Exception:
        raise ApiError("Could not decode/save image.", 400)

    return {"message": "Image uploaded.", "image_file": f"images/uploads/{safe_name}"}


# ------------------------------ Orders ---------------------------------
def list_orders(admin, query_params):
    _require_admin(admin)
    status = query_params.get("status")
    where, params = ["1=1"], []
    if status:
        where.append("o.order_status=%s")
        params.append(status)
    with db_cursor() as cur:
        cur.execute(
            f"""SELECT o.order_id, o.order_number, o.total_amount, o.payment_method,
                       o.payment_status, o.order_status, o.created_at,
                       u.first_name, u.last_name, u.email
                FROM orders o JOIN users u ON u.user_id = o.user_id
                WHERE {' AND '.join(where)} ORDER BY o.created_at DESC""",
            params,
        )
        return {"orders": cur.fetchall()}


def search_orders(admin, query_params):
    _require_admin(admin)
    q = (query_params.get("q") or "").strip()
    if not q:
        raise ApiError("Provide a search term (order number or customer email).")
    with db_cursor() as cur:
        cur.execute(
            """SELECT o.order_id, o.order_number, o.total_amount, o.order_status, o.created_at,
                      u.first_name, u.last_name, u.email
               FROM orders o JOIN users u ON u.user_id = o.user_id
               WHERE o.order_number LIKE %s OR u.email LIKE %s
               ORDER BY o.created_at DESC""",
            (f"%{q}%", f"%{q}%"),
        )
        return {"orders": cur.fetchall()}


def update_order_status(admin, order_id, data):
    _require_admin(admin)
    new_status = data.get("order_status")
    valid = {"PLACED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"}
    if new_status not in valid:
        raise ApiError("Invalid order status.")
    with db_cursor(commit=True) as cur:
        cur.execute("UPDATE orders SET order_status=%s WHERE order_id=%s", (new_status, order_id))
        cur.execute(
            "INSERT INTO order_tracking (order_id, status, note) VALUES (%s,%s,%s)",
            (order_id, new_status, data.get("note", f"Status updated to {new_status}.")),
        )
    return {"message": "Order status updated."}


# ------------------------------ Users -----------------------------------
def list_users(admin):
    _require_admin(admin)
    with db_cursor() as cur:
        cur.execute(
            """SELECT user_id, first_name, last_name, email, phone, city, state, created_at
               FROM users ORDER BY created_at DESC"""
        )
        return {"users": cur.fetchall()}


# ------------------------------ Reviews -----------------------------------
def list_reviews(admin):
    _require_admin(admin)
    with db_cursor() as cur:
        cur.execute(
            """SELECT r.review_id, r.rating, r.title, r.comment, r.created_at,
                      p.product_name, u.first_name, u.last_name
               FROM reviews r
               JOIN products p ON p.product_id = r.product_id
               JOIN users u ON u.user_id = r.user_id
               ORDER BY r.created_at DESC"""
        )
        return {"reviews": cur.fetchall()}


def delete_review(admin, review_id):
    _require_admin(admin)
    with db_cursor(commit=True) as cur:
        cur.execute("DELETE FROM reviews WHERE review_id=%s", (review_id,))
    return {"message": "Review deleted."}
