/* =====================================================================
   cart.js
   -------
   Powers cart.html: list active cart items + saved-for-later items,
   update quantity, remove, save-for-later / move-to-cart, and the
   cart summary panel.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader("cart");
  micsRenderFooter();
  micsLoadCart();
});

async function micsLoadCart() {
  try {
    const data = await micsApi("/cart");
    micsRenderCartItems(data.items);
    micsRenderSavedItems(data.saved_for_later);
    document.getElementById("mics-summary-count").textContent = data.item_count;
    document.getElementById("mics-summary-subtotal").textContent = "₹" + data.subtotal.toLocaleString("en-IN");
  } catch (err) {
    document.getElementById("mics-cart-items").innerHTML = `<p>${err.message}</p>`;
  }
}

function micsRenderCartItems(items) {
  const container = document.getElementById("mics-cart-items");
  if (!items.length) {
    container.innerHTML = `<p style="color:#777;">Your cart is empty. <a href="shop.html">Go shopping &rarr;</a></p>`;
    return;
  }
  container.innerHTML = items.map((item) => `
    <div class="mics-cart-row">
      <img src="${item.image_file}" alt="${item.product_name}">
      <div style="flex:1;">
        <a href="product.html?id=${item.product_id}" style="color:#222; font-weight:bold; text-decoration:none;">${item.product_name}</a>
        <p class="mics-price">₹${Number(item.price).toLocaleString("en-IN")}</p>
      </div>
      <div class="mics-qty-control">
        <button onclick="micsCartUpdateQty(${item.cart_id}, ${item.quantity - 1})">−</button>
        <span>${item.quantity}</span>
        <button onclick="micsCartUpdateQty(${item.cart_id}, ${item.quantity + 1})">+</button>
      </div>
      <div>
        <button class="mics-btn mics-btn-outline" onclick="micsCartSaveLater(${item.cart_id})">Save for later</button>
        <button class="mics-btn mics-btn-danger" onclick="micsCartRemove(${item.cart_id})">Remove</button>
      </div>
    </div>
  `).join("");
}

function micsRenderSavedItems(items) {
  const container = document.getElementById("mics-saved-items");
  if (!items.length) {
    container.innerHTML = `<p style="color:#777;">Nothing saved for later.</p>`;
    return;
  }
  container.innerHTML = items.map((item) => `
    <div class="mics-cart-row">
      <img src="${item.image_file}" alt="${item.product_name}">
      <div style="flex:1;">
        <a href="product.html?id=${item.product_id}" style="color:#222; font-weight:bold; text-decoration:none;">${item.product_name}</a>
        <p class="mics-price">₹${Number(item.price).toLocaleString("en-IN")}</p>
      </div>
      <div>
        <button class="mics-btn mics-btn-navy" onclick="micsCartMoveToCart(${item.cart_id})">Move to cart</button>
        <button class="mics-btn mics-btn-danger" onclick="micsCartRemove(${item.cart_id})">Remove</button>
      </div>
    </div>
  `).join("");
}

async function micsCartUpdateQty(cartId, newQty) {
  try {
    if (newQty <= 0) { await micsCartRemove(cartId); return; }
    await micsApi(`/cart/${cartId}`, { method: "PUT", body: { quantity: newQty } });
    micsLoadCart();
    micsUpdateCartBadge();
  } catch (err) { micsToast(err.message, "error"); }
}

async function micsCartRemove(cartId) {
  try {
    await micsApi(`/cart/${cartId}`, { method: "DELETE" });
    micsToast("Item removed.", "success");
    micsLoadCart();
    micsUpdateCartBadge();
  } catch (err) { micsToast(err.message, "error"); }
}

async function micsCartSaveLater(cartId) {
  try {
    await micsApi(`/cart/${cartId}/save-for-later`, { method: "POST" });
    micsLoadCart();
    micsUpdateCartBadge();
  } catch (err) { micsToast(err.message, "error"); }
}

async function micsCartMoveToCart(cartId) {
  try {
    await micsApi(`/cart/${cartId}/move-to-cart`, { method: "POST" });
    micsLoadCart();
    micsUpdateCartBadge();
  } catch (err) { micsToast(err.message, "error"); }
}
