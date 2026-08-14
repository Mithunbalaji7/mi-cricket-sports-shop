"""
config.py
---------
Central configuration for the MI Cricket Sports Shop backend.

No web framework is used anywhere in this project (no Flask / Django /
FastAPI / Node). The backend is a plain Python process built on the
standard library's `http.server`, talking to MySQL via
`mysql-connector-python`.

All values can be overridden with environment variables so the same
code works in dev / college-lab / demo environments without editing
source files.
"""

import os

# ---------------------------------------------------------------------
# MySQL connection settings
# ---------------------------------------------------------------------
# ---------------------------------------------------------------------
# MySQL / TiDB Cloud connection settings
# ---------------------------------------------------------------------
DB_HOST = os.environ.get("DB_HOST", "localhost")
DB_PORT = int(os.environ.get("DB_PORT", "3306"))
DB_USER = os.environ.get("DB_USER", "root")
DB_PASSWORD = os.environ.get("DB_PASSWORD", "root123")
DB_NAME = os.environ.get("DB_NAME", "mi_cricket_shop")



# ---------------------------------------------------------------------
# Server settings
# ---------------------------------------------------------------------
SERVER_HOST = os.environ.get("MICRICKET_HOST", "0.0.0.0")
SERVER_PORT = int(os.environ.get("PORT", os.environ.get("MICRICKET_PORT", "8000")))

# ---------------------------------------------------------------------
# Paths
# PROJECT_ROOT is the top-level "project" folder -- it holds index.html,
# every other page, css/, js/, and images/. Static serving points
# straight at it so every page/asset is reachable at its normal path
# (e.g. /css/style.css, /js/shop.js, /images/bat1.jpg).
# ---------------------------------------------------------------------
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)
UPLOAD_DIR = os.path.join(PROJECT_ROOT, "images", "uploads")

# ---------------------------------------------------------------------
# Session / cookie settings
# ---------------------------------------------------------------------
SESSION_COOKIE_NAME = "mics_session"
GUEST_COOKIE_NAME = "mics_guest"
SESSION_LIFETIME_HOURS = 72

# ---------------------------------------------------------------------
# Misc business rules (kept in one place so they're easy to demo/tweak)
# ---------------------------------------------------------------------
FREE_SHIPPING_THRESHOLD = 2000.00
STANDARD_SHIPPING_FEE = 99.00
