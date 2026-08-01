/* =====================================================================
   payment.js
   ----------
   Powers payment.html: reads the shipping details saved by
   checkout.js, lets the shopper pick a DUMMY payment method (UPI /
   Card / Cash on Delivery -- no real gateway is contacted), places
   the order, and shows the confirmation with the order number.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader("cart");
  micsRenderFooter();

  const shippingRaw = sessionStorage.getItem("mics-shipping-details");
  if (!shippingRaw) {
    micsToast("Please complete the shipping details first.", "error");
    setTimeout(() => { window.location.href = "checkout.html"; }, 1200);
    return;
  }

  const total = sessionStorage.getItem("mics-checkout-total");
  document.getElementById("mics-payment-total").textContent = total ? `₹${Number(total).toLocaleString("en-IN")}` : "--";

  document.querySelectorAll(".mics-payment-option").forEach((el) => {
    el.addEventListener("click", () => {
      document.querySelectorAll(".mics-payment-option").forEach((o) => o.classList.remove("selected"));
      el.classList.add("selected");
      document.getElementById("mics-selected-method").value = el.dataset.method;
      micsRenderPaymentFields(el.dataset.method);
    });
  });

  document.getElementById("mics-place-order-btn").addEventListener("click", micsPlaceOrder);
});

function micsRenderPaymentFields(method) {
  const box = document.getElementById("mics-payment-fields");
  if (method === "UPI") {
    box.innerHTML = `<label>UPI ID</label><input type="text" id="mics-upi-id" placeholder="yourname@upi">`;
  } else if (method === "CARD") {
    box.innerHTML = `
      <label>Card Number</label><input type="text" id="mics-card-number" placeholder="4111 1111 1111 1111" maxlength="19">
      <div class="mics-flex">
        <div style="flex:1;"><label>Expiry</label><input type="text" id="mics-card-expiry" placeholder="MM/YY"></div>
        <div style="flex:1;"><label>CVV</label><input type="password" id="mics-card-cvv" placeholder="123" maxlength="3"></div>
      </div>
      <p style="font-size:12px; color:#777;">This is a dummy payment form. No real card is charged.</p>
    `;
  } else if (method === "COD") {
    box.innerHTML = `<p style="color:#333;">Pay in cash when your order is delivered.</p>`;
  } else {
    box.innerHTML = "";
  }
}

async function micsPlaceOrder() {
  const errorEl = document.getElementById("mics-payment-error");
  errorEl.textContent = "";
  const method = document.getElementById("mics-selected-method").value;
  if (!method) {
    errorEl.textContent = "Please choose a payment method.";
    return;
  }

  const shipping = JSON.parse(sessionStorage.getItem("mics-shipping-details") || "{}");
  const payload = { ...shipping, payment_method: method };

  const btn = document.getElementById("mics-place-order-btn");
  btn.disabled = true;
  btn.textContent = "Processing...";

  try {
    const result = await micsApi("/checkout/place-order", { method: "POST", body: payload });
    sessionStorage.removeItem("mics-shipping-details");
    sessionStorage.removeItem("mics-checkout-total");
    sessionStorage.removeItem("mics-checkout-coupon");
    micsUpdateCartBadge();

    document.getElementById("mics-payment-form-section").style.display = "none";
    const confirmBox = document.getElementById("mics-order-confirmation");
    confirmBox.style.display = "block";
    confirmBox.innerHTML = `
      <div class="mics-panel" style="text-align:center;">
        <h2 style="color:var(--navy);">✅ Order Placed!</h2>
        <p>Order Number: <b>${result.order_number}</b></p>
        <p>Total Paid: <b>₹${Number(result.total).toLocaleString("en-IN")}</b></p>
        <p>Payment Status: <b>${result.payment_status}</b></p>
        <a href="orders.html" class="mics-btn mics-btn-navy" style="margin-top:14px;">VIEW MY ORDERS</a>
        <a href="shop.html" class="mics-btn mics-btn-outline" style="margin-top:14px;">CONTINUE SHOPPING</a>
      </div>
    `;
  } catch (err) {
    errorEl.textContent = err.message;
    btn.disabled = false;
    btn.textContent = "PLACE ORDER";
  }
}
