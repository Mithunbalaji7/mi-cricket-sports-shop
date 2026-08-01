"""
routes/products.py
-------------------
Catalog browsing: list/search/filter/sort, product detail, related
products, and reviews & ratings.
"""

from db import db_cursor
from errors import ApiError

SORT_MAP = {
    "price_low": "price ASC",
    "price_high": "price DESC",
    "rating": "rating_avg DESC",
    "newest": "created_at DESC",
    "discount": "discount_percent DESC",
    "name": "product_name ASC",
}


def list_products(query_params):
    """Supports: category, min_price, max_price, sort, search, page, per_page,
    featured, new_arrival, trending, bestseller"""
    where = ["1=1"]
    params = []

    category = query_params.get("category")
    if category:
        where.append("c.slug=%s")
        params.append(category)

    search = query_params.get("search")
    if search:
        where.append("(p.product_name LIKE %s OR p.brand LIKE %s)")
        like = f"%{search}%"
        params.extend([like, like])

    min_price = query_params.get("min_price")
    if min_price:
        where.append("p.price >= %s")
        params.append(float(min_price))

    max_price = query_params.get("max_price")
    if max_price:
        where.append("p.price <= %s")
        params.append(float(max_price))

    for flag in ("featured", "new_arrival", "trending", "bestseller"):
        if query_params.get(flag) == "1":
            where.append(f"p.is_{flag}=1")

    sort_key = query_params.get("sort", "newest")
    order_by = SORT_MAP.get(sort_key, "p.created_at DESC")

    page = max(int(query_params.get("page", 1)), 1)
    per_page = min(max(int(query_params.get("per_page", 12)), 1), 48)
    offset = (page - 1) * per_page

    sql = f"""
        SELECT p.*, c.category_name, c.slug AS category_slug
        FROM products p
        JOIN categories c ON c.category_id = p.category_id
        WHERE {' AND '.join(where)}
        ORDER BY {order_by}
        LIMIT %s OFFSET %s
    """
    count_sql = f"""
        SELECT COUNT(*) AS total
        FROM products p JOIN categories c ON c.category_id = p.category_id
        WHERE {' AND '.join(where)}
    """

    with db_cursor() as cur:
        cur.execute(count_sql, params)
        total = cur.fetchone()["total"]
        cur.execute(sql, params + [per_page, offset])
        rows = cur.fetchall()

    return {
        "products": rows,
        "page": page,
        "per_page": per_page,
        "total": total,
        "total_pages": max((total + per_page - 1) // per_page, 1),
    }


def get_categories():
    with db_cursor() as cur:
        cur.execute("SELECT * FROM categories ORDER BY category_name")
        return {"categories": cur.fetchall()}


def get_product(product_id):
    with db_cursor() as cur:
        cur.execute(
            """SELECT p.*, c.category_name, c.slug AS category_slug
               FROM products p JOIN categories c ON c.category_id = p.category_id
               WHERE p.product_id=%s""",
            (product_id,),
        )
        product = cur.fetchone()
    if not product:
        raise ApiError("Product not found.", 404)
    return {"product": product}


def related_products(product_id, limit=4):
    with db_cursor() as cur:
        cur.execute("SELECT category_id FROM products WHERE product_id=%s", (product_id,))
        row = cur.fetchone()
        if not row:
            raise ApiError("Product not found.", 404)
        cur.execute(
            """SELECT * FROM products
               WHERE category_id=%s AND product_id != %s
               ORDER BY rating_avg DESC LIMIT %s""",
            (row["category_id"], product_id, limit),
        )
        return {"related": cur.fetchall()}


def get_reviews(product_id):
    with db_cursor() as cur:
        cur.execute(
            """SELECT r.review_id, r.rating, r.title, r.comment, r.created_at,
                      u.first_name, u.last_name
               FROM reviews r JOIN users u ON u.user_id = r.user_id
               WHERE r.product_id=%s ORDER BY r.created_at DESC""",
            (product_id,),
        )
        reviews = cur.fetchall()
    return {"reviews": reviews, "count": len(reviews)}


def add_review(user, product_id, data):
    if not user:
        raise ApiError("You must be logged in to leave a review.", 401)
    rating = data.get("rating")
    try:
        rating = int(rating)
    except (TypeError, ValueError):
        raise ApiError("Rating must be a number between 1 and 5.")
    if rating < 1 or rating > 5:
        raise ApiError("Rating must be between 1 and 5.")

    title = (data.get("title") or "").strip()
    comment = (data.get("comment") or "").strip()

    with db_cursor(commit=True) as cur:
        cur.execute(
            """INSERT INTO reviews (product_id, user_id, rating, title, comment)
               VALUES (%s, %s, %s, %s, %s)""",
            (product_id, user["user_id"], rating, title, comment),
        )
        # Recompute aggregate rating
        cur.execute(
            "SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE product_id=%s",
            (product_id,),
        )
        agg = cur.fetchone()
        cur.execute(
            "UPDATE products SET rating_avg=%s, rating_count=%s WHERE product_id=%s",
            (round(agg["avg_r"] or 0, 1), agg["cnt"], product_id),
        )
    return {"message": "Review submitted."}


def log_recently_viewed(user, guest_id, product_id):
    with db_cursor(commit=True) as cur:
        cur.execute(
            """INSERT INTO recently_viewed (user_id, guest_id, product_id)
               VALUES (%s, %s, %s)""",
            (user["user_id"] if user else None, None if user else guest_id, product_id),
        )
