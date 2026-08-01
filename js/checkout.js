/* =====================================================================
   checkout.js
   -----------
   Powers checkout.html: shows the order summary (subtotal / discount /
   shipping / total), lets the shopper apply a coupon, and collects the
   shipping address. On submit, the shipping details + coupon are
   stashed in sessionStorage and the shopper is sent to payment.html to
   finish with a (dummy) payment method.
   ===================================================================== */

let micsAppliedCoupon = null;

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader("cart");
  micsRenderFooter();
  micsLoadSummary();
  micsPrefillAddress();

  document.getElementById("mics-apply-coupon").addEventListener("click", micsApplyCoupon);
  document.getElementById("mics-checkout-form").addEventListener("submit", micsSubmitShipping);
});

async function micsLoadSummary(couponCode) {
  const box = document.getElementById("mics-order-summary");
  try {
    const query = couponCode ? `?coupon_code=${encodeURIComponent(couponCode)}` : "";
    const data = await micsApi("/checkout/summary" + query);
    box.innerHTML = `
      <p>Subtotal: <b>₹${data.subtotal.toLocaleString("en-IN")}</b></p>
      <p>Discount: <b>−₹${data.discount.toLocaleString("en-IN")}</b> ${data.coupon_code ? `(code: ${data.coupon_code})` : ""}</p>
      <p>Shipping: <b>${data.shipping_fee > 0 ? "₹" + data.shipping_fee.toLocaleString("en-IN") : "FREE"}</b></p>
      <hr>
      <p style="font-size:18px;">Total: <b>₹${data.total.toLocaleString("en-IN")}</b></p>
    `;
    sessionStorage.setItem("mics-checkout-total", data.total);
    sessionStorage.setItem("mics-checkout-coupon", data.coupon_code || "");
  } catch (err) {
    box.innerHTML = `<p>${err.message} <a href="cart.html">Return to cart</a></p>`;
  }
}

async function micsApplyCoupon() {
  const code = document.getElementById("mics-coupon-input").value.trim();
  const errorEl = document.getElementById("mics-coupon-error");
  errorEl.textContent = "";
  if (!code) return;
  try {
    await micsLoadSummary(code);
    micsAppliedCoupon = code;
    micsToast("Coupon applied!", "success");
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsPrefillAddress() {
  try {
    const data = await micsApi("/auth/profile");
    const u = data.user;
    document.getElementById("mics-ship-name").value = `${u.first_name} ${u.last_name || ""}`.trim();
    document.getElementById("mics-ship-phone").value = u.phone || "";
    document.getElementById("mics-ship-address").value = u.address_line || "";
    document.getElementById("mics-ship-city").value = u.city || "";
    document.getElementById("mics-ship-state").value = u.state || "";
    document.getElementById("mics-ship-pincode").value = u.pincode || "";
  } catch (err) {
    micsToast("Please log in to checkout.", "error");
    setTimeout(() => { window.location.href = "login.html?redirect=checkout.html"; }, 1200);
  }
}

function micsSubmitShipping(e) {
  e.preventDefault();
  const shipping = {
    shipping_name: document.getElementById("mics-ship-name").value.trim(),
    shipping_phone: document.getElementById("mics-ship-phone").value.trim(),
    shipping_address: document.getElementById("mics-ship-address").value.trim(),
    shipping_city: document.getElementById("mics-ship-city").value.trim(),
    shipping_state: document.getElementById("mics-ship-state").value.trim(),
    shipping_pincode: document.getElementById("mics-ship-pincode").value.trim(),
    coupon_code: micsAppliedCoupon,
  };
  const errorEl = document.getElementById("mics-shipping-error");
  for (const [key, val] of Object.entries(shipping)) {
    if (key !== "coupon_code" && !val) {
      errorEl.textContent = "Please fill in every shipping field.";
      return;
    }
  }
  errorEl.textContent = "";
  sessionStorage.setItem("mics-shipping-details", JSON.stringify(shipping));
  window.location.href = "payment.html";
}
