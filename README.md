# MI Cricket Sports Shop — Full Stack (Dummy) E-Commerce Project

A complete e-commerce storefront built with **plain HTML/CSS/JavaScript**
on the frontend and **pure Python (standard library `http.server`) +
MySQL** on the backend — **no frameworks** (no Flask, Django, FastAPI,
Node/Express, PHP, React, Bootstrap or jQuery anywhere in this project).

Theme: Navy Blue `rgb(0,0,153)` + Gold `#DDA520`, matching the original
storefront design.

---

## 1. Requirements

- Python 3.9+
- MySQL 8.0+ (server running locally or reachable over network)
- One Python package: `mysql-connector-python` (see `requirements.txt`)

## 2. Installation

### Step 1 — Install the Python dependency
```bash
pip install -r requirements.txt
```

### Step 2 — Create the database
Open a MySQL client (e.g. `mysql -u root -p`) and run:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```
This creates the `mi_cricket_shop` database, all tables, and seeds the
full product catalog (bats, balls, accessories), a set of dummy
coupons, and a placeholder admin row.

### Step 3 — Set a real admin password
`seed.sql` can't run Python's password hashing, so it inserts a
placeholder. Generate a working one:
```bash
cd backend
python create_admin.py
```
This creates/updates the admin login to `username=admin`,
`password=Admin@123` (pass your own username/password as arguments to
customize: `python create_admin.py myadmin MyP@ssw0rd`).

### Step 4 — Configure the database connection (optional)
By default the backend connects to `localhost:3306` with user `root`
and no password. Override with environment variables if needed:
```bash
set MICRICKET_DB_HOST=localhost
set MICRICKET_DB_USER=root
set MICRICKET_DB_PASSWORD=yourpassword
set MICRICKET_DB_NAME=mi_cricket_shop
```
(On Linux/macOS use `export` instead of `set`.)

### Step 5 — Start the server

**Windows:** double-click `start.bat` (or run it from a terminal).

**Any OS:**
```bash
cd backend
python server.py
```

Then open **http://localhost:8000/index.html** in your browser.

---

## 3. Project Structure

```
project/
├── backend/
│   ├── server.py           # http.server app: routing + static file serving
│   ├── config.py            # DB / server / path configuration
│   ├── db.py                 # MySQL connection pool + cursor helper
│   ├── security.py          # PBKDF2-HMAC-SHA256 password hashing (stdlib)
│   ├── session_manager.py   # Cookie-based session lookup (MySQL-backed)
│   ├── create_admin.py       # One-time script to set the admin password
│   └── routes/
│       ├── auth.py           # Register / Login / Forgot-Reset Password / Profile
│       ├── products.py       # Catalog, search/filter/sort, reviews
│       ├── cart.py           # Cart (guest + logged-in), save for later
│       ├── wishlist.py       # Wishlist
│       ├── checkout.py       # Order summary, coupon, place order
│       ├── orders.py         # Order history, tracking, invoice
│       ├── admin.py          # Admin login, product/order/user/review CRUD
│       └── misc.py           # Newsletter, contact form, coupon validation
├── database/
│   ├── schema.sql
│   └── seed.sql
├── css/
│   ├── style.css             # Theme (navy/gold), layout, components
│   └── responsive.css        # Mobile breakpoints
├── js/
│   ├── api.js                 # fetch() wrapper + toast notifications
│   ├── main.js                # Shared header/nav/footer, dark mode, back-to-top
│   ├── shop.js                # Home sections + catalog (search/filter/sort/pagination)
│   ├── product.js             # Product detail: gallery/zoom, reviews
│   ├── cart.js / wishlist.js
│   ├── checkout.js / payment.js
│   ├── orders.js              # Order history, tracking, invoice
│   ├── profile.js
│   ├── admin.js                # Admin panel logic
│   └── auth.js                 # Login / Register / Forgot-Reset Password
├── images/                    # Product images + images/uploads (admin uploads)
├── index.html                 # Home (featured/new/trending/bestsellers/offers)
├── shop.html                  # Full catalog with search/filter/sort
├── product.html
├── cart.html
├── wishlist.html
├── checkout.html
├── payment.html
├── orders.html
├── profile.html
├── login.html                 # Includes inline Forgot/Reset Password
├── register.html
├── admin.html                 # Single-page admin panel
├── contact.html
├── about.html
├── faq.html
├── privacy.html
├── terms.html
├── 404.html
├── README.md
├── requirements.txt
└── start.bat
```

## 4. Architecture Notes

- **No framework, anywhere.** The backend is a single `Handler` class
  built on `http.server.BaseHTTPRequestHandler` with a small regex
  routing table (see `backend/server.py`). It serves every static
  file (HTML/CSS/JS/images) directly from the project folder AND
  exposes a JSON REST API under `/api/...`.
- **Sessions** are a random token (via `secrets.token_hex`) stored in
  a MySQL `sessions` table and sent back as an `HttpOnly` cookie — no
  server-side framework session middleware is used.
- **Passwords** are hashed with `hashlib.pbkdf2_hmac` (260,000
  iterations, random salt) — see `backend/security.py`.
- **Guest carts** use a separate cookie (`mics_guest`); items are
  merged into the user's cart automatically on login/register.
- **Payments are 100% dummy.** UPI/Card forms are cosmetic; no real
  gateway is contacted. Card numbers are never stored.
- **Image uploads** in the Admin Panel are sent as base64 JSON (no
  multipart parser needed) and saved under `images/uploads/`.

## 5. Default Logins

| Role     | Username / Email | Password         |
|----------|-------------------|------------------|
| Admin    | `admin`            | `Admin@123` (or whatever you passed to `create_admin.py`) |
| Customer | *(register your own via `register.html`)* | — |

## 6. Feature Checklist

Auth: Login · Register · Forgot/Reset Password · Logout · Profile · Address · Change Password
Shop: Search · Category Filter · Price Filter · Sort · Pagination · Product Details · Image Zoom · Related Products · Stock Status
Cart & Wishlist: Add/Remove/Update Qty · Save for Later · Move to Cart
Checkout: Shipping Address · Order Summary · Coupon Codes · Dummy UPI/Card/COD Payment
Orders: Order History · Order Tracking (dummy timeline) · Invoice (printable)
Reviews: Star Ratings · Comments · Aggregate Rating
Admin: Separate Login · Dashboard/Statistics · Product CRUD + Image Upload · Order Management (status updates + search) · User List · Review Moderation
Extras: Newsletter Signup · Contact Form · Dark Mode · Back to Top · Toast Notifications · FAQ Accordion · Recently Viewed · Recommended Products · Fully Responsive Design

---

*This is a demo/portfolio project. All payments, shipments and order
tracking are simulated — no real transactions occur.*
