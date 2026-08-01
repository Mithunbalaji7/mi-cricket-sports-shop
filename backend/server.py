"""
server.py
=========
Entry point for the MI Cricket Sports Shop backend.

- Built ONLY on Python's standard library `http.server` (no Flask, no
  Django, no Node). MySQL access goes through mysql-connector-python.
- Serves every existing file (HTML/CSS/JPG) from the project root
  EXACTLY as before -- nothing about the original site changes.
- Serves the new plain-HTML pages the same way (they live in the same
  project folder and call the JSON API below via fetch()).
- Exposes a small JSON REST API under /api/... for everything dynamic:
  auth, products, cart, wishlist, checkout, orders, admin, misc.

Run with:
    cd backend
    python server.py
Then open:  http://localhost:8000/CSS%20PROJECT%20INDEX.html
"""

import json
import mimetypes
import os
import re
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie

import config
import security
import session_manager
from errors import ApiError
from routes import auth, products, cart, wishlist, checkout, orders, admin, misc


# =======================================================================
# Routing table
# Each entry: (HTTP_METHOD, compiled regex, handler)
# Handlers receive (ctx, match, query, body) and return a plain dict
# (or list) that gets JSON-encoded, OR raise ApiError.
# `ctx` carries the resolved user/admin/guest_id for this request.
# =======================================================================

def route(method, pattern):
    compiled = re.compile("^" + pattern + "$")

    def decorator(fn):
        ROUTES.append((method, compiled, fn))
        return fn

    return decorator


ROUTES = []

# ---------------------------- Auth -------------------------------------
@route("POST", r"/api/auth/register")
def r_register(ctx, m, q, body):
    result = auth.register(body)
    cart.merge_guest_cart_into_user(ctx["guest_id"], result["user"]["user_id"])
    ctx["set_session_token"] = result["session_token"]
    return result


@route("POST", r"/api/auth/login")
def r_login(ctx, m, q, body):
    result = auth.login(body)
    cart.merge_guest_cart_into_user(ctx["guest_id"], result["user"]["user_id"])
    ctx["set_session_token"] = result["session_token"]
    return result


@route("POST", r"/api/auth/logout")
def r_logout(ctx, m, q, body):
    return auth.logout(ctx["cookies"])


@route("POST", r"/api/auth/forgot-password")
def r_forgot(ctx, m, q, body):
    return auth.forgot_password(body)


@route("POST", r"/api/auth/reset-password")
def r_reset(ctx, m, q, body):
    return auth.reset_password(body)


@route("GET", r"/api/auth/profile")
def r_get_profile(ctx, m, q, body):
    return auth.get_profile(ctx["user"])


@route("PUT", r"/api/auth/profile")
def r_update_profile(ctx, m, q, body):
    return auth.update_profile(ctx["user"], body)


@route("POST", r"/api/auth/change-password")
def r_change_password(ctx, m, q, body):
    return auth.change_password(ctx["user"], body)


# -------------------------- Products -------------------------------------
@route("GET", r"/api/products")
def r_list_products(ctx, m, q, body):
    return products.list_products(q)


@route("GET", r"/api/categories")
def r_categories(ctx, m, q, body):
    return products.get_categories()


@route("GET", r"/api/products/(?P<id>\d+)")
def r_get_product(ctx, m, q, body):
    pid = int(m.group("id"))
    products.log_recently_viewed(ctx["user"], ctx["guest_id"], pid)
    return products.get_product(pid)


@route("GET", r"/api/products/(?P<id>\d+)/related")
def r_related(ctx, m, q, body):
    return products.related_products(int(m.group("id")))


@route("GET", r"/api/products/(?P<id>\d+)/reviews")
def r_get_reviews(ctx, m, q, body):
    return products.get_reviews(int(m.group("id")))


@route("POST", r"/api/products/(?P<id>\d+)/reviews")
def r_add_review(ctx, m, q, body):
    return products.add_review(ctx["user"], int(m.group("id")), body)


@route("GET", r"/api/recommended")
def r_recommended(ctx, m, q, body):
    return misc.recommended_products()


@route("GET", r"/api/reviews/recent")
def r_recent_reviews(ctx, m, q, body):
    return misc.recent_reviews()


# ---------------------------- Cart ----------------------------------------
@route("GET", r"/api/cart")
def r_get_cart(ctx, m, q, body):
    return cart.get_cart(ctx["user"], ctx["guest_id"])


@route("POST", r"/api/cart")
def r_add_cart(ctx, m, q, body):
    return cart.add_to_cart(ctx["user"], ctx["guest_id"], body.get("product_id"), body.get("quantity", 1))


@route("PUT", r"/api/cart/(?P<id>\d+)")
def r_update_cart(ctx, m, q, body):
    return cart.update_quantity(ctx["user"], ctx["guest_id"], int(m.group("id")), body.get("quantity"))


@route("DELETE", r"/api/cart/(?P<id>\d+)")
def r_remove_cart(ctx, m, q, body):
    return cart.remove_item(ctx["user"], ctx["guest_id"], int(m.group("id")))


@route("POST", r"/api/cart/(?P<id>\d+)/save-for-later")
def r_save_later(ctx, m, q, body):
    return cart.save_for_later(ctx["user"], ctx["guest_id"], int(m.group("id")), True)


@route("POST", r"/api/cart/(?P<id>\d+)/move-to-cart")
def r_unsave_later(ctx, m, q, body):
    return cart.save_for_later(ctx["user"], ctx["guest_id"], int(m.group("id")), False)


# --------------------------- Wishlist --------------------------------------
@route("GET", r"/api/wishlist")
def r_get_wishlist(ctx, m, q, body):
    return wishlist.get_wishlist(ctx["user"])


@route("POST", r"/api/wishlist")
def r_add_wishlist(ctx, m, q, body):
    return wishlist.add_to_wishlist(ctx["user"], body.get("product_id"))


@route("DELETE", r"/api/wishlist/(?P<id>\d+)")
def r_remove_wishlist(ctx, m, q, body):
    return wishlist.remove_from_wishlist(ctx["user"], int(m.group("id")))


@route("POST", r"/api/wishlist/(?P<id>\d+)/move-to-cart")
def r_wishlist_move(ctx, m, q, body):
    return wishlist.move_to_cart(ctx["user"], int(m.group("id")))


# --------------------------- Checkout ---------------------------------------
@route("GET", r"/api/checkout/summary")
def r_order_summary(ctx, m, q, body):
    return checkout.order_summary(ctx["user"], ctx["guest_id"], q.get("coupon_code"))


@route("POST", r"/api/checkout/place-order")
def r_place_order(ctx, m, q, body):
    return checkout.place_order(ctx["user"], ctx["guest_id"], body)


@route("POST", r"/api/coupon/validate")
def r_validate_coupon(ctx, m, q, body):
    return misc.validate_coupon(body)


# ---------------------------- Orders -----------------------------------------
@route("GET", r"/api/orders")
def r_order_history(ctx, m, q, body):
    return orders.order_history(ctx["user"])


@route("GET", r"/api/orders/(?P<id>\d+)")
def r_order_detail(ctx, m, q, body):
    return orders.order_detail(ctx["user"], int(m.group("id")))


@route("GET", r"/api/orders/(?P<id>\d+)/track")
def r_order_track(ctx, m, q, body):
    return orders.track_order(ctx["user"], int(m.group("id")))


@route("GET", r"/api/orders/(?P<id>\d+)/invoice")
def r_order_invoice(ctx, m, q, body):
    return orders.invoice(ctx["user"], int(m.group("id")))


# ----------------------------- Misc -------------------------------------------
@route("POST", r"/api/newsletter")
def r_newsletter(ctx, m, q, body):
    return misc.subscribe_newsletter(body)


@route("POST", r"/api/contact")
def r_contact(ctx, m, q, body):
    return misc.submit_contact(body)


# ----------------------------- Admin -------------------------------------------
@route("POST", r"/api/admin/login")
def r_admin_login(ctx, m, q, body):
    result = admin.login(body)
    ctx["set_session_token"] = result["session_token"]
    return result


@route("GET", r"/api/admin/dashboard")
def r_admin_dashboard(ctx, m, q, body):
    return admin.dashboard_stats(ctx["admin"])


@route("POST", r"/api/admin/products")
def r_admin_add_product(ctx, m, q, body):
    return admin.add_product(ctx["admin"], body)


@route("PUT", r"/api/admin/products/(?P<id>\d+)")
def r_admin_edit_product(ctx, m, q, body):
    return admin.edit_product(ctx["admin"], int(m.group("id")), body)


@route("DELETE", r"/api/admin/products/(?P<id>\d+)")
def r_admin_delete_product(ctx, m, q, body):
    return admin.delete_product(ctx["admin"], int(m.group("id")))


@route("POST", r"/api/admin/upload-image")
def r_admin_upload(ctx, m, q, body):
    return admin.upload_image(ctx["admin"], body)


@route("GET", r"/api/admin/orders")
def r_admin_orders(ctx, m, q, body):
    return admin.list_orders(ctx["admin"], q)


@route("GET", r"/api/admin/orders/search")
def r_admin_orders_search(ctx, m, q, body):
    return admin.search_orders(ctx["admin"], q)


@route("PUT", r"/api/admin/orders/(?P<id>\d+)/status")
def r_admin_order_status(ctx, m, q, body):
    return admin.update_order_status(ctx["admin"], int(m.group("id")), body)


@route("GET", r"/api/admin/users")
def r_admin_users(ctx, m, q, body):
    return admin.list_users(ctx["admin"])


@route("GET", r"/api/admin/reviews")
def r_admin_reviews(ctx, m, q, body):
    return admin.list_reviews(ctx["admin"])


@route("DELETE", r"/api/admin/reviews/(?P<id>\d+)")
def r_admin_delete_review(ctx, m, q, body):
    return admin.delete_review(ctx["admin"], int(m.group("id")))


# =======================================================================
# HTTP handler
# =======================================================================
class Handler(BaseHTTPRequestHandler):
    server_version = "MICricketShop/1.0"

    # ---- helpers ---------------------------------------------------
    def _cookies(self):
        raw = self.headers.get("Cookie")
        jar = SimpleCookie(raw) if raw else SimpleCookie()
        return {k: v.value for k, v in jar.items()}

    def _read_body(self):
        length = int(self.headers.get("Content-Length", 0) or 0)
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        content_type = self.headers.get("Content-Type", "")
        if "application/json" in content_type:
            try:
                return json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError:
                return {}
        if "application/x-www-form-urlencoded" in content_type:
            parsed = urllib.parse.parse_qs(raw.decode("utf-8"))
            return {k: v[0] for k, v in parsed.items()}
        return {}

    def _build_ctx(self):
        cookies = self._cookies()
        guest_id = cookies.get(config.GUEST_COOKIE_NAME)
        return {
            "cookies": cookies,
            "user": session_manager.current_user(cookies),
            "admin": session_manager.current_admin(cookies),
            "guest_id": guest_id,
            "set_session_token": None,
            "new_guest_id": None if guest_id else security.generate_token(12),
        }

    def _send_json(self, status, payload, ctx=None):
        body = json.dumps(payload, default=str).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        if ctx:
            if ctx.get("set_session_token"):
                self.send_header(
                    "Set-Cookie",
                    f"{config.SESSION_COOKIE_NAME}={ctx['set_session_token']}; Path=/; HttpOnly; Max-Age={config.SESSION_LIFETIME_HOURS*3600}",
                )
            if ctx.get("new_guest_id"):
                self.send_header(
                    "Set-Cookie",
                    f"{config.GUEST_COOKIE_NAME}={ctx['new_guest_id']}; Path=/; Max-Age=2592000",
                )
        self.end_headers()
        self.wfile.write(body)

    def _serve_static(self, path):
        """Serve any file that already exists in the project folder
        (original site OR newly added static pages/js/css/images)
        completely unchanged, byte for byte."""
        rel_path = urllib.parse.unquote(path.lstrip("/"))
        full_path = os.path.normpath(os.path.join(config.PROJECT_ROOT, rel_path))

        # Prevent path traversal outside the project root
        if not full_path.startswith(config.PROJECT_ROOT):
            self.send_error(403, "Forbidden")
            return

        if os.path.isdir(full_path):
            full_path = os.path.join(full_path, "index.html")

        if not os.path.isfile(full_path):
            self._send_404_page()
            return

        mime_type, _ = mimetypes.guess_type(full_path)
        mime_type = mime_type or "application/octet-stream"
        with open(full_path, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _send_404_page(self):
        custom_404 = os.path.join(config.PROJECT_ROOT, "404.html")
        self.send_response(404)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        if os.path.isfile(custom_404):
            with open(custom_404, "rb") as f:
                self.wfile.write(f.read())
        else:
            self.wfile.write(b"<h1>404 Not Found</h1>")

    def _dispatch(self, method):
        parsed = urllib.parse.urlparse(self.path)
        query = {k: v[0] for k, v in urllib.parse.parse_qs(parsed.query).items()}

        if not parsed.path.startswith("/api/"):
            if method == "GET":
                self._serve_static(parsed.path)
            else:
                self.send_error(405, "Method Not Allowed")
            return

        ctx = self._build_ctx()
        body = self._read_body() if method in ("POST", "PUT", "DELETE") else {}

        for route_method, pattern, handler_fn in ROUTES:
            if route_method != method:
                continue
            match = pattern.match(parsed.path)
            if match:
                try:
                    result = handler_fn(ctx, match, query, body)
                    self._send_json(200, result, ctx)
                except ApiError as e:
                    self._send_json(e.status, {"error": e.message}, ctx)
                except Exception as e:  # pragma: no cover
                    self._send_json(500, {"error": f"Server error: {e}"}, ctx)
                return

        self._send_json(404, {"error": "API route not found."})

    def do_GET(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")

    def do_PUT(self):
        self._dispatch("PUT")

    def do_DELETE(self):
        self._dispatch("DELETE")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def log_message(self, format, *fmt_args):
        print(f"[{self.log_date_time_string()}] {self.address_string()} - {format % fmt_args}")


def main():
    mimetypes.init()
    server = ThreadingHTTPServer((config.SERVER_HOST, config.SERVER_PORT), Handler)
    print(f"MI Cricket Sports Shop backend running on http://{config.SERVER_HOST}:{config.SERVER_PORT}")
    print(f"Serving project root: {config.PROJECT_ROOT}")
    print(f"Try: http://localhost:{config.SERVER_PORT}/index.html")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down.")
        server.shutdown()


if __name__ == "__main__":
    main()
