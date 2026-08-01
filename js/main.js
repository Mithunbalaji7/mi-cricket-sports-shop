/* =====================================================================
   main.js
   -------
   Shared page chrome and small cross-page utilities: the header/nav
   and footer (kept visually identical to the original site's navy +
   gold nav so new pages feel native), dark mode toggle, back-to-top,
   the cart badge, the reusable product-card renderer, recently-viewed
   (localStorage) and the compare list (localStorage).

   Depends on api.js being loaded first (uses micsApi / micsToast).
   ===================================================================== */

/* ------------------------- Header / Nav links --------------------------- */
const MICS_NAV_LINKS = [
  { href: "index.html", label: "HOME", key: "home" },
  { href: "shop.html", label: "SHOP", key: "shop" },
  { href: "shop.html#search", label: "SEARCH", key: "search" },
  { href: "cart.html", label: "CART", key: "cart", badge: true },
  { href: "wishlist.html", label: "WISHLIST", key: "wishlist" },
  { href: "contact.html", label: "CONTACT", key: "contact" },
  { href: "about.html", label: "ABOUT US", key: "about" },
];

function micsRenderHeader(activeKey) {
  const mount = document.getElementById("mics-header-mount");
  if (!mount) return;

  const navItems = MICS_NAV_LINKS.map((link) => {
    const activeCls = link.key === activeKey ? "active" : "";
    const badge = link.badge ? ` <span id="mics-cart-badge" class="mics-cart-badge"></span>` : "";
    return `<li class="${activeCls}"><a href="${link.href}">${link.label}${badge}</a></li>`;
  }).join("");

  mount.innerHTML = `
    <header class="mics-header">
      <h1>MI CRICKET SPORTS SHOP</h1>
      <p>Cricket is full of theorists who can ruin your game in no time</p>
    </header>
    <ul class="mics-topnav">
      ${navItems}
      <li><a href="profile.html">PROFILE</a></li>
      <li id="mics-auth-slot"><a href="login.html">LOGIN</a></li>
      <li><button id="mics-darkmode-btn" class="mics-darkmode-toggle" type="button">🌙 Dark Mode</button></li>
    </ul>
  `;

  micsRefreshAuthSlot();
  micsUpdateCartBadge();
}

function micsRenderFooter() {
  const mount = document.getElementById("mics-footer-mount");
  if (!mount) return;
  mount.innerHTML = `
    <div class="mics-footer">
      <p>PROPRIETOR: MITHUN BALAJI R M<br>
         EMAIL: micricket7777@gmail.com<br>
         CONTACT: +91 9941113387 or 044 0764 7603<br>
         © 2026 MI Cricket Shop. Developed by Mithun Balaji R M.<br>
         This is a personal e-commerce demo project created for learning and
          portfolio showcase purposes only.
         </p>
      <p style="font-size:12px;">
        <a href="faq.html" style="color:var(--gold);">FAQ</a> ·
        <a href="privacy.html" style="color:var(--gold);">Privacy Policy</a> ·
        <a href="terms.html" style="color:var(--gold);">Terms</a> ·
        <a href="about.html" style="color:var(--gold);">About</a>
      </p>
    </div>
    <button id="mics-back-to-top" title="Back to top">↑</button>
  `;
  micsInitBackToTop();
}

async function micsRefreshAuthSlot() {
  const slot = document.getElementById("mics-auth-slot");
  if (!slot) return;
  try {
    const data = await micsApi("/auth/profile");
    const name = data.user.first_name || "Account";
    slot.innerHTML = `<a href="profile.html">HI, ${name.toUpperCase()}</a>`;
  } catch (e) {
    slot.innerHTML = `<a href="login.html">LOGIN</a>`;
  }
}

async function micsUpdateCartBadge() {
  const badge = document.getElementById("mics-cart-badge");
  if (!badge) return;
  try {
    const data = await micsApi("/cart");
    badge.textContent = data.item_count > 0 ? data.item_count : "";
  } catch (e) {
    /* silent -- badge just stays empty if the backend isn't reachable yet */
  }
}

/* ------------------------- Dark mode ------------------------------------- */
function micsInitDarkMode() {
  document.body.classList.add("mics-page");
  const stored = localStorage.getItem("mics-dark-mode");
  if (stored === "on") document.body.classList.add("dark-mode");

  document.addEventListener("click", (e) => {
    if (e.target && e.target.id === "mics-darkmode-btn") {
      document.body.classList.toggle("dark-mode");
      const isDark = document.body.classList.contains("dark-mode");
      localStorage.setItem("mics-dark-mode", isDark ? "on" : "off");
    }
  });
}

/* ------------------------- Back to top ------------------------------------ */
function micsInitBackToTop() {
  const btn = document.getElementById("mics-back-to-top");
  if (!btn) return;
  window.addEventListener("scroll", () => {
    btn.style.display = window.scrollY > 400 ? "block" : "none";
  });
  btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

/* ------------------------- Recently viewed (localStorage) ------------------ */
function micsAddRecentlyViewed(product) {
  let list = JSON.parse(localStorage.getItem("mics-recently-viewed") || "[]");
  list = list.filter((p) => p.product_id !== product.product_id);
  list.unshift(product);
  list = list.slice(0, 8);
  localStorage.setItem("mics-recently-viewed", JSON.stringify(list));
}

function micsGetRecentlyViewed() {
  return JSON.parse(localStorage.getItem("mics-recently-viewed") || "[]");
}

/* ------------------------- Compare list (localStorage) --------------------- */
function micsGetCompareList() {
  return JSON.parse(localStorage.getItem("mics-compare-list") || "[]");
}
function micsToggleCompare(productId) {
  let list = micsGetCompareList();
  if (list.includes(productId)) {
    list = list.filter((id) => id !== productId);
  } else {
    if (list.length >= 4) {
      micsToast("You can compare up to 4 products at a time.", "error");
      return micsGetCompareList();
    }
    list.push(productId);
  }
  localStorage.setItem("mics-compare-list", JSON.stringify(list));
  return list;
}

/* ------------------------- Product card renderer (shared) ------------------ */
function micsProductCard(p) {
  const stockCls = p.stock_qty <= 0 ? "mics-out-stock" : p.stock_qty <= 5 ? "mics-low-stock" : "mics-in-stock";
  const stockLabel = p.stock_qty <= 0 ? "Out of stock" : p.stock_qty <= 5 ? `Only ${p.stock_qty} left` : "In stock";
  return `
    <div class="mics-card mics-product-card" data-product-id="${p.product_id}">
      <span class="mics-wishlist-icon" onclick="micsQuickWishlist(${p.product_id}, event)">♡</span>
      <a href="product.html?id=${p.product_id}">
        <img src="${p.image_file}" alt="${p.product_name}">
      </a>
      <div class="mics-product-title">${p.product_name}</div>
      <div>
        <span class="mics-price">₹${Number(p.price).toLocaleString("en-IN")}</span>
        <span class="mics-mrp">₹${Number(p.mrp).toLocaleString("en-IN")}</span>
        <span class="mics-discount">(${p.discount_percent}% OFF)</span>
      </div>
      <div style="margin:8px 0;"><span class="mics-stock-badge ${stockCls}">${stockLabel}</span></div>
      <button class="mics-btn" ${p.stock_qty <= 0 ? "disabled" : ""} onclick="micsQuickAddToCart(${p.product_id}, event)">ADD TO CART</button>
      <a class="mics-btn mics-btn-outline" style="margin-top:6px;" href="product.html?id=${p.product_id}">VIEW</a>
    </div>
  `;
}

async function micsQuickAddToCart(productId, evt) {
  if (evt) evt.preventDefault();
  try {
    await micsApi("/cart", { method: "POST", body: { product_id: productId, quantity: 1 } });
    micsToast("Added to cart!", "success");
    micsUpdateCartBadge();
  } catch (e) {
    micsToast(e.message, "error");
  }
}

async function micsQuickWishlist(productId, evt) {
  if (evt) evt.preventDefault();
  try {
    await micsApi("/wishlist", { method: "POST", body: { product_id: productId } });
    micsToast("Added to wishlist!", "success");
  } catch (e) {
    micsToast(e.message, "error");
  }
}

/* ------------------------- Page bootstrap ----------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  micsInitDarkMode();
});
