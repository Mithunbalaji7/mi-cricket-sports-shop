/* =====================================================================
   wishlist.js
   -----------
   Powers wishlist.html: list wishlist items, remove, move-to-cart.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader("wishlist");
  micsRenderFooter();
  micsLoadWishlist();
});

async function micsLoadWishlist() {
  const grid = document.getElementById("mics-wishlist-grid");
  try {
    const data = await micsApi("/wishlist");
    if (!data.items.length) {
      grid.innerHTML = `<p style="color:#777;">Your wishlist is empty. <a href="shop.html">Browse products &rarr;</a></p>`;
      return;
    }
    grid.innerHTML = data.items.map((item) => `
      <div class="mics-card mics-product-card">
        <a href="product.html?id=${item.product_id}"><img src="${item.image_file}" alt="${item.product_name}"></a>
        <div class="mics-product-title">${item.product_name}</div>
        <span class="mics-price">₹${Number(item.price).toLocaleString("en-IN")}</span>
        <span class="mics-mrp">₹${Number(item.mrp).toLocaleString("en-IN")}</span>
        <div style="margin-top:10px;">
          <button class="mics-btn mics-btn-navy" onclick="micsWishlistMoveToCart(${item.product_id})">Move to cart</button>
          <button class="mics-btn mics-btn-danger" onclick="micsWishlistRemove(${item.product_id})">Remove</button>
        </div>
      </div>
    `).join("");
  } catch (err) {
    grid.innerHTML = `<p style="color:#777;">${err.message}</p>`;
  }
}

async function micsWishlistRemove(productId) {
  try {
    await micsApi(`/wishlist/${productId}`, { method: "DELETE" });
    micsLoadWishlist();
  } catch (err) { micsToast(err.message, "error"); }
}

async function micsWishlistMoveToCart(productId) {
  try {
    await micsApi(`/wishlist/${productId}/move-to-cart`, { method: "POST" });
    micsToast("Moved to cart.", "success");
    micsLoadWishlist();
    micsUpdateCartBadge();
  } catch (err) { micsToast(err.message, "error"); }
}
