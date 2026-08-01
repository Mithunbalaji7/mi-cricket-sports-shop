-- =====================================================================
-- MI CRICKET SPORTS SHOP - SEED DATA
-- Mirrors the exact products, prices, discounts and image filenames
-- already hardcoded in "CSS PROJECT INDEX.html" so the dynamic shop
-- pages show the SAME catalog as the original static homepage.
-- =====================================================================
USE mi_cricket_shop;

-- ---------------------------------------------------------------------
-- CATEGORIES
-- ---------------------------------------------------------------------
INSERT INTO categories (category_name, slug) VALUES
('Cricket Bats', 'bats'),
('Cricket Balls', 'balls'),
('Cricket Accessories', 'accessories');

-- ---------------------------------------------------------------------
-- PRODUCTS: CRICKET BATS  (category_id = 1)
-- ---------------------------------------------------------------------
INSERT INTO products
  (category_id, product_name, brand, description, price, mrp, discount_percent, image_file, stock_qty, is_featured, is_new_arrival, is_trending, is_bestseller, rating_avg, rating_count)
VALUES
(1, 'SPARTAN BAT (MSD EDITION)',      'Spartan',      'Player-edition English Willow bat inspired by MSD, built for power hitting.', 4399, 7999, 65, 'images/bat.jpg',  18, 1, 0, 1, 1, 4.6, 128),
(1, 'KOOKABURRA BAT (ENGLISH WILLOW)','Kookaburra',   'Premium grade English Willow bat with a light pick-up.',                       3399, 7999, 30, 'images/bat1.jpg', 22, 0, 0, 0, 0, 4.3, 64),
(1, 'MRF BAT (VIRAT KOHLI EDITION)',  'MRF',          'Kohli signature edition bat, big middle for aggressive strokeplay.',           5399, 8999, 45, 'images/bat2.jpg', 15, 1, 0, 1, 0, 4.7, 201),
(1, 'GREY-NICOLLS BAT (ENGLISH WILLOW)','Grey-Nicolls','Grade 1 English Willow with a traditional profile.',                          9399, 12999, 45, 'images/bat3.jpg', 9,  0, 1, 0, 0, 4.5, 37),
(1, 'GM BAT (ENGLISH WILLOW)',        'GM',           'Gunn & Moore Grade 1 willow, low swell for quick bat speed.',                  8399, 11999, 65, 'images/bat4.jpg', 11, 0, 1, 0, 0, 4.4, 29),
(1, 'REEBOK BAT (ENGLISH WILLOW)',    'Reebok',       'Balanced English Willow bat for all-round batting.',                          8399, 12999, 45, 'images/bat5.jpg', 14, 0, 0, 0, 0, 4.1, 18),
(1, 'NIKE BAT (DHONI EDITION)',       'Nike',         'Dhoni edition bat with reinforced edges.',                                     4999, 3999, 25, 'images/bat7.jpg', 20, 0, 1, 1, 0, 4.0, 12),
(1, 'ADIDAS BAT (SACHIN EDITION)',    'Adidas',       'Sachin edition bat, classic profile with a full face.',                       5399, 8999, 30, 'images/bat6.jpg', 16, 0, 0, 0, 1, 4.2, 45),
(1, 'SG BAT (KASHMIR WILLOW)',        'SG',           'Durable Kashmir Willow bat, great for practice and club cricket.',            3399, 5999, 30, 'images/bat9.jpg', 30, 0, 0, 0, 1, 4.0, 56);

-- ---------------------------------------------------------------------
-- PRODUCTS: CRICKET BALLS  (category_id = 2)
-- ---------------------------------------------------------------------
INSERT INTO products
  (category_id, product_name, brand, description, price, mrp, discount_percent, image_file, stock_qty, is_featured, is_new_arrival, is_trending, is_bestseller, rating_avg, rating_count)
VALUES
(2, 'SG BALL (INDIAN TEST BALL)',        'SG',         'Four-piece leather test ball used in Indian domestic cricket.', 3499, 2999, 20, 'images/ball1.jpg', 40, 0, 0, 0, 1, 4.3, 33),
(2, 'KOOKABURRA BALL (SNA TEST BALL)',   'Kookaburra', 'Seam-and-nose-adjusted test ball with consistent swing.',       4499, 6999, 30, 'images/ball2.jpg', 35, 1, 0, 0, 0, 4.5, 51),
(2, 'DUKES BALL (ENGLISH TEST BALL)',    'Dukes',      'Hand-stitched English test ball, prized for lateral movement.', 4499, 6999, 30, 'images/ball3.jpg', 25, 1, 0, 1, 0, 4.6, 40),
(2, 'SG BALL (INDIAN WHITE BALL)',       'SG',         'White ball for limited-overs cricket, high visibility.',        1499, 2999, 50, 'images/ball4.jpg', 60, 0, 1, 1, 0, 4.1, 22),
(2, 'KOOKABURRA BALL (SNA WHITE BALL)',  'Kookaburra', 'Limited-overs white ball with durable lacquer coating.',        3499, 2999, 40, 'images/ball5.jpg', 28, 0, 0, 0, 0, 4.0, 19),
(2, 'DUKES BALL (ENGLISH WHITE BALL)',   'Dukes',      'English white ball for ODIs and league matches.',                3499, 2999, 40, 'images/ball6.jpg', 20, 0, 0, 0, 0, 4.0, 15),
(2, 'SG BALL (INDIAN D/N TEST BALL)',    'SG',         'Day/night pink ball with extra lacquer for visibility.',        3499, 5999, 45, 'images/ball7.jpg', 18, 0, 1, 0, 0, 4.2, 11),
(2, 'KOOKABURRA BALL (SNA D/N TEST BALL)','Kookaburra','Pink day/night ball, tuned seam for evening swing.',             4499, 6999, 45, 'images/ball8.jpg', 17, 0, 0, 0, 0, 4.3, 9),
(2, 'DUKES BALL (ENGLISH D/N TEST BALL)','Dukes',      'English pink ball for day/night test matches.',                  5499, 7999, 45, 'images/ball9.jpg', 12, 0, 0, 0, 0, 4.4, 8);

-- ---------------------------------------------------------------------
-- PRODUCTS: CRICKET ACCESSORIES  (category_id = 3)
-- ---------------------------------------------------------------------
INSERT INTO products
  (category_id, product_name, brand, description, price, mrp, discount_percent, image_file, stock_qty, is_featured, is_new_arrival, is_trending, is_bestseller, rating_avg, rating_count)
VALUES
(3, 'KOOKABURRA BATTING GLOVES',   'Kookaburra', 'Batting gloves with reinforced pittards leather palm.',        4499, 7999, 50, 'images/gloves1.jpg', 24, 1, 0, 0, 1, 4.4, 61),
(3, 'GREY-NICOLLS BATTING GLOVES', 'Grey-Nicolls','Lightweight batting gloves with mesh back for ventilation.',   5499, 7999, 45, 'images/gloves2.jpg', 19, 0, 0, 0, 0, 4.2, 27),
(3, 'MRF BATTING GLOVES',          'MRF',        'Pro-level batting gloves with multi-sectional finger protection.', 3499, 5999, 45, 'images/gloves3.jpg', 26, 0, 1, 0, 0, 4.0, 14),
(3, 'GM WK GLOVES',                'GM',         'Wicketkeeping gloves with extra padded pouch.',                6499, 8999, 35, 'images/wkgloves1.jpg', 10, 0, 0, 1, 0, 4.5, 22),
(3, 'SG WK GLOVES',                'SG',         'Wicketkeeping gloves with reinforced webbing.',                 5499, 7999, 45, 'images/wkgloves2.jpg', 13, 0, 0, 0, 0, 4.1, 16),
(3, 'SS WK GLOVES',                'SS',         'Entry-level wicketkeeping gloves for club cricket.',            3499, 6999, 40, 'images/wkgloves3.jpg', 21, 0, 0, 0, 0, 3.9, 8),
(3, 'PUMA CRICKET HELMET',         'Puma',       'ABS shell helmet with adjustable titanium grille.',             3499, 5999, 45, 'images/helmet1.jpg', 15, 1, 0, 1, 1, 4.6, 88),
(3, 'MASURI CRICKET HELMET',       'Masuri',     'British Safety Standard certified batting helmet.',             3499, 5999, 45, 'images/helmet2.jpg', 12, 0, 0, 0, 0, 4.7, 73),
(3, 'SHEREY CRICKET HELMET',       'Sherey',     'Lightweight helmet with adjustable rear dial.',                 3499, 5999, 45, 'images/helmet3.jpg', 17, 0, 1, 0, 0, 4.0, 20);

-- ---------------------------------------------------------------------
-- Standalone accessory images already in the project that weren't in
-- the homepage grid (kept as their own catalog rows so nothing in the
-- image folder goes to waste).
-- ---------------------------------------------------------------------
INSERT INTO products
  (category_id, product_name, brand, description, price, mrp, discount_percent, image_file, stock_qty, is_featured, is_new_arrival, is_trending, is_bestseller, rating_avg, rating_count)
VALUES
(3, 'BATTING PADS',   'MI Cricket', 'Front-facing batting pads with high-density foam.', 2799, 4499, 38, 'images/Batting pads.jpg',   30, 0, 1, 0, 0, 4.2, 10),
(3, 'BATTING GLOVES',  'MI Cricket', 'All-purpose batting gloves for everyday practice.', 1999, 3499, 42, 'images/batting gloves.jpg', 40, 0, 0, 0, 0, 4.0, 6),
(3, 'CRICKET HELMET',  'MI Cricket', 'Standard cricket helmet, ideal for junior players.', 2999, 4999, 40, 'images/cricket helmet.jpg', 22, 0, 0, 0, 0, 3.8, 5),
(3, 'WICKETKEEPING GLOVES','MI Cricket','Padded keeping gloves for club-level wicketkeepers.', 2499, 4499, 44, 'images/keeping gloves.jpg', 18, 0, 0, 0, 0, 4.1, 7),
(3, 'THIGH GUARD',     'MI Cricket', 'Single thigh guard with elastic strap fastening.',   999, 1799, 44, 'images/thigh guard.jpg',    50, 0, 0, 0, 0, 3.9, 4);

-- ---------------------------------------------------------------------
-- DUMMY ADMIN LOGIN
-- username: admin   password: Admin@123
-- (password_hash below is a placeholder; backend/create_admin.py
--  regenerates a real werkzeug/pbkdf2-style hash on first run)
-- ---------------------------------------------------------------------
INSERT INTO admins (username, password_hash) VALUES
('admin', 'REPLACE_ON_FIRST_RUN');

-- ---------------------------------------------------------------------
-- DUMMY COUPONS
-- ---------------------------------------------------------------------
INSERT INTO coupons (code, discount_percent, min_order_amount, active) VALUES
('MICRICKET10', 10, 1000, 1),
('WELCOME5',     5,    0, 1),
('BIGHIT20',    20, 5000, 1);
