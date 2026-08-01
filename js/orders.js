/* =====================================================================
   orders.js
   ---------
   Powers orders.html: Order History list, an inline Order Tracking
   timeline (dummy), and an inline Invoice view -- both expand under
   the relevant order row rather than needing separate pages.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader("profile");
  micsRenderFooter();
  micsLoadOrders();
});

const ORDER_STATUS_LABELS = {
  PLACED: "Order Placed",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

async function micsLoadOrders() {
  const container = document.getElementById("mics-orders-list");
  try {
    const data = await micsApi("/orders");
    if (!data.orders.length) {
      container.innerHTML = `<p style="color:#777;">You haven't placed any orders yet. <a href="shop.html">Start shopping &rarr;</a></p>`;
      return;
    }
    container.innerHTML = data.orders.map((o) => `
      <div class="mics-panel" style="margin-bottom:14px;">
        <div class="mics-flex" style="justify-content:space-between; align-items:center;">
          <div>
            <p style="margin:0; font-weight:bold; color:#222;">Order #${o.order_number}</p>
            <p style="margin:0; color:#777; font-size:13px;">Placed on ${new Date(o.created_at).toLocaleDateString()}</p>
          </div>
          <div style="text-align:right;">
            <p style="margin:0; font-weight:bold; color:var(--price-red, #b12704);">₹${Number(o.total_amount).toLocaleString("en-IN")}</p>
            <p style="margin:0; font-size:13px;">${ORDER_STATUS_LABELS[o.order_status] || o.order_status}</p>
          </div>
        </div>
        <div class="mics-flex" style="margin-top:10px;">
          <button class="mics-btn mics-btn-outline" onclick="micsToggleTracking(${o.order_id})">TRACK ORDER</button>
          <button class="mics-btn mics-btn-outline" onclick="micsToggleInvoice(${o.order_id})">VIEW INVOICE</button>
        </div>
        <div id="mics-tracking-${o.order_id}" style="display:none; margin-top:14px;"></div>
        <div id="mics-invoice-${o.order_id}" style="display:none; margin-top:14px;"></div>
      </div>
    `).join("");
  } catch (err) {
    container.innerHTML = `<p>${err.message}</p>`;
  }
}

async function micsToggleTracking(orderId) {
  const box = document.getElementById(`mics-tracking-${orderId}`);
  const isOpen = box.style.display === "block";
  document.querySelectorAll('[id^="mics-tracking-"]').forEach((el) => (el.style.display = "none"));
  if (isOpen) return;

  box.style.display = "block";
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi(`/orders/${orderId}/track`);
    box.innerHTML = `
      <h4 style="color:var(--navy);">Order Timeline</h4>
      <ul style="list-style:none; padding:0;">
        ${data.timeline.map((t) => `
          <li style="padding:8px 0; border-left:3px solid var(--navy); padding-left:12px; margin-bottom:6px;">
            <b>${ORDER_STATUS_LABELS[t.status] || t.status}</b><br>
            <span style="font-size:13px; color:#666;">${t.note || ""} — ${new Date(t.updated_at).toLocaleString()}</span>
          </li>
        `).join("")}
      </ul>
    `;
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

async function micsToggleInvoice(orderId) {
  const box = document.getElementById(`mics-invoice-${orderId}`);
  const isOpen = box.style.display === "block";
  document.querySelectorAll('[id^="mics-invoice-"]').forEach((el) => (el.style.display = "none"));
  if (isOpen) return;

  box.style.display = "block";
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi(`/orders/${orderId}/invoice`);
    const inv = data.invoice;
    box.innerHTML = `
      <h4 style="color:var(--navy);">Invoice</h4>
      <p><b>Billed To:</b> ${inv.billed_to.name}, ${inv.billed_to.address}, ${inv.billed_to.city}, ${inv.billed_to.state} - ${inv.billed_to.pincode}<br>Phone: ${inv.billed_to.phone}</p>
      <table class="mics-table">
        <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
        <tbody>
          ${inv.items.map((it) => `
            <tr><td>${it.product_name}</td><td>${it.quantity}</td>
                <td>₹${Number(it.unit_price).toLocaleString("en-IN")}</td>
                <td>₹${Number(it.line_total).toLocaleString("en-IN")}</td></tr>
          `).join("")}
        </tbody>
      </table>
      <p style="margin-top:10px;">Subtotal: ₹${Number(inv.subtotal).toLocaleString("en-IN")}<br>
         Discount: −₹${Number(inv.discount_amount).toLocaleString("en-IN")}<br>
         Shipping: ₹${Number(inv.shipping_fee).toLocaleString("en-IN")}<br>
         <b>Total: ₹${Number(inv.total_amount).toLocaleString("en-IN")}</b></p>
      <p style="font-size:13px; color:#777;">Payment: ${inv.payment_method} (${inv.payment_status})</p>
      <button class="mics-btn mics-btn-outline" onclick="window.print()">PRINT INVOICE</button>
    `;
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}
