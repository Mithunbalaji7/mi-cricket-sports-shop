-- =====================================================================
-- MI CRICKET SPORTS SHOP - DATABASE SCHEMA
-- Engine: MySQL 8.0+
-- Purpose: Backing store for the dummy full-stack layer added on top
--          of the existing static HTML/CSS storefront.
-- Author:  Senior Full Stack build (generated)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS mi_cricket_shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mi_cricket_shop;

-- ---------------------------------------------------------------------
-- CATEGORIES
-- Matches the section headings already used on CSS PROJECT INDEX.html
-- (CRICKET BATS / CRICKET BALLS / CRICKET ACCESSORIES)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    category_id     INT AUTO_INCREMENT PRIMARY KEY,
    category_name   VARCHAR(100) NOT NULL UNIQUE,
    slug            VARCHAR(100) NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- PRODUCTS
-- image_file stores the EXACT existing filename (e.g. 'bat1.jpg') so
-- product pages can keep pointing at the original images unchanged.
-- ---------------------------------------------------------------------
CREATE TABLE products (
    product_id       INT AUTO_INCREMENT PRIMARY KEY,
    category_id      INT NOT NULL,
    product_name     VARCHAR(150) NOT NULL,
    brand            VARCHAR(60),
    description      TEXT,
    price            DECIMAL(10,2) NOT NULL,
    mrp              DECIMAL(10,2) NOT NULL,
    discount_percent INT DEFAULT 0,
    image_file        VARCHAR(120) NOT NULL,
    gallery_files     VARCHAR(400) DEFAULT NULL COMMENT 'comma-separated extra image files for the gallery',
    stock_qty        INT NOT NULL DEFAULT 25,
    is_featured      TINYINT(1) DEFAULT 0,
    is_new_arrival   TINYINT(1) DEFAULT 0,
    is_trending      TINYINT(1) DEFAULT 0,
    is_bestseller    TINYINT(1) DEFAULT 0,
    rating_avg       DECIMAL(2,1) DEFAULT 0.0,
    rating_count     INT DEFAULT 0,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- USERS  (storefront customers)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    first_name    VARCHAR(60) NOT NULL,
    last_name     VARCHAR(60),
    email         VARCHAR(120) NOT NULL UNIQUE,
    phone         VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    address_line  VARCHAR(255),
    city          VARCHAR(80),
    state         VARCHAR(80),
    pincode       VARCHAR(12),
    reset_token   VARCHAR(64) DEFAULT NULL COMMENT 'dummy forgot-password token',
    reset_expiry  DATETIME DEFAULT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- ADMINS  (separate login, kept apart from customer users on purpose)
-- ---------------------------------------------------------------------
CREATE TABLE admins (
    admin_id      INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(60) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- SESSIONS  (very small hand-rolled session table since no framework
-- is used -- backend/modules/auth.py issues a random token as a cookie
-- and looks it up here on every request)
-- ---------------------------------------------------------------------
CREATE TABLE sessions (
    session_token VARCHAR(64) PRIMARY KEY,
    user_id       INT DEFAULT NULL,
    admin_id      INT DEFAULT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at    DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- CART  (also used for guest carts via a browser-side guest_id cookie)
-- ---------------------------------------------------------------------
CREATE TABLE cart (
    cart_id      INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT DEFAULT NULL,
    guest_id     VARCHAR(64) DEFAULT NULL COMMENT 'used when not logged in',
    product_id   INT NOT NULL,
    quantity     INT NOT NULL DEFAULT 1,
    saved_later  TINYINT(1) DEFAULT 0 COMMENT '1 = Saved for later, out of active cart',
    added_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- WISHLIST
-- ---------------------------------------------------------------------
CREATE TABLE wishlist (
    wishlist_id  INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT NOT NULL,
    product_id   INT NOT NULL,
    added_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_wish (user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- ORDERS + ORDER ITEMS
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    order_id         INT AUTO_INCREMENT PRIMARY KEY,
    order_number     VARCHAR(20) NOT NULL UNIQUE COMMENT 'e.g. MICS-20260721-0001',
    user_id          INT NOT NULL,
    subtotal         DECIMAL(10,2) NOT NULL,
    discount_amount  DECIMAL(10,2) DEFAULT 0,
    shipping_fee     DECIMAL(10,2) DEFAULT 0,
    total_amount     DECIMAL(10,2) NOT NULL,
    payment_method   ENUM('UPI','CARD','COD') NOT NULL,
    payment_status   ENUM('PENDING','PAID','FAILED') DEFAULT 'PAID' COMMENT 'dummy gateway always succeeds unless COD',
    order_status     ENUM('PLACED','PACKED','SHIPPED','OUT_FOR_DELIVERY','DELIVERED','CANCELLED') DEFAULT 'PLACED',
    shipping_name    VARCHAR(120) NOT NULL,
    shipping_phone   VARCHAR(20) NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    shipping_city    VARCHAR(80) NOT NULL,
    shipping_state   VARCHAR(80) NOT NULL,
    shipping_pincode VARCHAR(12) NOT NULL,
    coupon_code      VARCHAR(30) DEFAULT NULL,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE order_items (
    order_item_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id      INT NOT NULL,
    product_id    INT NOT NULL,
    product_name  VARCHAR(150) NOT NULL COMMENT 'snapshot at time of order',
    unit_price    DECIMAL(10,2) NOT NULL,
    quantity      INT NOT NULL,
    line_total    DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);

-- Dummy order-tracking timeline, one row per status change
CREATE TABLE order_tracking (
    tracking_id  INT AUTO_INCREMENT PRIMARY KEY,
    order_id     INT NOT NULL,
    status       VARCHAR(40) NOT NULL,
    note         VARCHAR(200),
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- REVIEWS + RATINGS
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
    review_id    INT AUTO_INCREMENT PRIMARY KEY,
    product_id   INT NOT NULL,
    user_id      INT NOT NULL,
    rating       TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title        VARCHAR(120),
    comment      TEXT,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- CONTACT MESSAGES  (from the existing "contact us.html" -- new API
-- endpoint only; the original page is not modified)
-- ---------------------------------------------------------------------
CREATE TABLE contact_messages (
    message_id  INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    email       VARCHAR(120) NOT NULL,
    subject     VARCHAR(150),
    message     TEXT NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- NEWSLETTER
-- ---------------------------------------------------------------------
CREATE TABLE newsletter_subscribers (
    subscriber_id INT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(120) NOT NULL UNIQUE,
    subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- COUPONS (dummy)
-- ---------------------------------------------------------------------
CREATE TABLE coupons (
    coupon_id        INT AUTO_INCREMENT PRIMARY KEY,
    code             VARCHAR(30) NOT NULL UNIQUE,
    discount_percent INT NOT NULL,
    min_order_amount DECIMAL(10,2) DEFAULT 0,
    active           TINYINT(1) DEFAULT 1,
    expires_at       DATE DEFAULT NULL
);

-- ---------------------------------------------------------------------
-- RECENTLY VIEWED (server-side log, mirrors the localStorage version
-- used for guests; useful for the admin "View Statistics" screen)
-- ---------------------------------------------------------------------
CREATE TABLE recently_viewed (
    view_id     INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT DEFAULT NULL,
    guest_id    VARCHAR(64) DEFAULT NULL,
    product_id  INT NOT NULL,
    viewed_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- Helpful indexes
-- ---------------------------------------------------------------------
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_featured ON products(is_featured, is_trending, is_bestseller, is_new_arrival);
CREATE INDEX idx_cart_user ON cart(user_id);
CREATE INDEX idx_cart_guest ON cart(guest_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_reviews_product ON reviews(product_id);
