/* product.js -- powers product.html */

let micsSelectedRating = 0;
let micsCurrentProduct = null;

function micsGetProductId() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

document.addEventListener("DOMContentLoaded", async () => {
  micsRenderHeader("shop");
  micsRenderFooter();

  const productId = micsGetProductId();
  if (!productId) {
    document.getElementById("mics-product-detail").innerHTML = `<p>No product selected.</p>`;
    return;
  }

  try {
    const data = await micsApi(`/products/${productId}`);
    micsCurrentProduct = data.product;
    micsRenderProduct(data.product);
    micsAddRecentlyViewed(data.product);
    micsLoadRelated(productId);
    micsLoadReviews(productId);
  } catch (err) {
    document.getElementById("mics-product-detail").innerHTML = `<p>${err.message}</p>`;
  }

  micsInitStarInput();
  document.getElementById("mics-submit-review").addEventListener("click", micsSubmitReview);
  document.getElementById("mics-zoom-overlay").addEventListener("click", () => {
    document.getElementById("mics-zoom-overlay").style.display = "none";
  });
});

function micsRenderProduct(p) {
  document.getElementById("mics-breadcrumb").innerHTML =
    `<a href="shop.html">Shop</a> &raquo; <a href="shop.html?category=${p.category_slug}">${p.category_name}</a> &raquo; ${p.product_name}`;

  const stockCls = p.stock_qty <= 0 ? "mics-out-stock" : p.stock_qty <= 5 ? "mics-low-stock" : "mics-in-stock";
  const stockLabel = p.stock_qty <= 0 ? "Out of stock" : p.stock_qty <= 5 ? `Only ${p.stock_qty} left in stock` : "In stock";

  document.getElementById("mics-product-detail").innerHTML = `
    <div style="flex:1; min-width:300px;">
      <img id="mics-gallery-main" class="mics-gallery-main" src="${p.image_file}" alt="${p.product_name}" onclick="micsOpenZoom('${p.image_file}')">
      <div class="mics-gallery-thumbs">
        <img src="${p.image_file}" onclick="micsSwapMain('${p.image_file}')">
      </div>
    </div>
    <div class="mics-panel" style="flex:1; min-width:300px;">
      <h1 style="color:var(--navy); font-size:22px;">${p.product_name}</h1>
      <p style="color:#666;">Brand: <b>${p.brand || "MI Cricket"}</b></p>
      <div style="margin:10px 0;">
        <span style="color:#f5a623; font-size:16px;">${"★".repeat(Math.round(p.rating_avg))}${"☆".repeat(5 - Math.round(p.rating_avg))}</span>
        <span style="color:#777; font-size:13px;"> (${p.rating_count} ratings)</span>
      </div>
      <div>
        <span class="mics-price" style="font-size:26px;">₹${Number(p.price).toLocaleString("en-IN")}</span>
        <span class="mics-mrp">₹${Number(p.mrp).toLocaleString("en-IN")}</span>
        <span class="mics-discount">(${p.discount_percent}% OFF)</span>
      </div>
      <p style="margin:14px 0; color:#333;">${p.description || ""}</p>
      <span class="mics-stock-badge ${stockCls}">${stockLabel}</span>

      <div class="mics-qty-control">
        <button onclick="micsChangeQty(-1)">−</button>
        <span id="mics-qty-value">1</span>
        <button onclick="micsChangeQty(1)">+</button>
      </div>

      <div class="mics-flex">
        <button class="mics-btn mics-btn-navy" ${p.stock_qty <= 0 ? "disabled" : ""} onclick="micsAddCurrentToCart()">ADD TO CART</button>
        <button class="mics-btn" onclick="micsAddCurrentToWishlist()">♡ WISHLIST</button>
        <button class="mics-btn mics-btn-outline" onclick="micsAddToCompareCurrent()">+ COMPARE</button>
      </div>
    </div>
  `;
}

function micsSwapMain(src) { document.getElementById("mics-gallery-main").src = src; }
function micsOpenZoom(src) {
  document.getElementById("mics-zoom-img").src = src;
  document.getElementById("mics-zoom-overlay").style.display = "flex";
}

let micsQty = 1;
function micsChangeQty(delta) {
  micsQty = Math.max(1, micsQty + delta);
  document.getElementById("mics-qty-value").textContent = micsQty;
}

async function micsAddCurrentToCart() {
  try {
    await micsApi("/cart", { method: "POST", body: { product_id: micsCurrentProduct.product_id, quantity: micsQty } });
    micsToast("Added to cart!", "success");
    micsUpdateCartBadge();
  } catch (err) { micsToast(err.message, "error"); }
}

async function micsAddCurrentToWishlist() {
  try {
    await micsApi("/wishlist", { method: "POST", body: { product_id: micsCurrentProduct.product_id } });
    micsToast("Added to wishlist!", "success");
  } catch (err) { micsToast(err.message, "error"); }
}

function micsAddToCompareCurrent() {
  micsToggleCompare(micsCurrentProduct.product_id);
  micsToast("Added to comparison list.", "success");
}

async function micsLoadRelated(productId) {
  const grid = document.getElementById("mics-related-grid");
  try {
    const data = await micsApi(`/products/${productId}/related`);
    grid.innerHTML = data.related.length
      ? data.related.map(micsProductCard).join("")
      : `<p style="color:#777;">No related products found.</p>`;
  } catch (err) {
    grid.innerHTML = `<p style="color:#777;">Could not load related products.</p>`;
  }
}

/* --------------------------- Reviews --------------------------------- */
function micsInitStarInput() {
  const stars = document.querySelectorAll("#mics-star-input span");
  stars.forEach((star) => {
    star.addEventListener("click", () => {
      micsSelectedRating = parseInt(star.dataset.val, 10);
      stars.forEach((s) => s.classList.toggle("active", parseInt(s.dataset.val, 10) <= micsSelectedRating));
    });
  });
}

async function micsSubmitReview() {
  const errorEl = document.getElementById("mics-review-error");
  errorEl.textContent = "";
  if (!micsSelectedRating) {
    errorEl.textContent = "Please select a star rating.";
    return;
  }
  try {
    await micsApi(`/products/${micsCurrentProduct.product_id}/reviews`, {
      method: "POST",
      body: {
        rating: micsSelectedRating,
        title: document.getElementById("mics-review-title").value,
        comment: document.getElementById("mics-review-comment").value,
      },
    });
    micsToast("Review submitted. Thank you!", "success");
    document.getElementById("mics-review-title").value = "";
    document.getElementById("mics-review-comment").value = "";
    micsLoadReviews(micsCurrentProduct.product_id);
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsLoadReviews(productId) {
  const list = document.getElementById("mics-reviews-list");
  try {
    const data = await micsApi(`/products/${productId}/reviews`);
    if (!data.reviews.length) {
      list.innerHTML = `<p style="color:#777;">No reviews yet. Be the first to review this product!</p>`;
      return;
    }
    list.innerHTML = data.reviews.map((r) => `
      <div class="mics-card" style="margin-bottom:10px;">
        <div style="color:#f5a623;">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
        <p style="font-weight:bold; margin:6px 0 2px; color:#222;">${r.title || ""}</p>
        <p style="color:#333;">${r.comment || ""}</p>
        <p style="font-size:12px; color:#777;">— ${r.first_name} ${r.last_name || ""}</p>
      </div>
    `).join("");
  } catch (err) {
    list.innerHTML = `<p style="color:#777;">Could not load reviews.</p>`;
  }
}
