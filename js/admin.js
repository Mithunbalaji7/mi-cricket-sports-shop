/* =====================================================================
   admin.js
   --------
   Powers admin.html as a single-page admin panel:
     - Admin Login (separate from customer login)
     - Dashboard (stats + recent orders)
     - Manage Products (add / edit / delete / upload image)
     - Manage Orders (list / search / update status)
     - Manage Users (view)
     - Manage Reviews (view / delete)
   Tabs are switched client-side; nothing here is a framework, just
   plain DOM manipulation.
   ===================================================================== */

let micsAdminCategories = [];

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("mics-admin-login-form").addEventListener("submit", micsAdminLogin);
  document.getElementById("mics-admin-logout-btn").addEventListener("click", micsAdminLogout);

  document.querySelectorAll(".mics-admin-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => micsSwitchTab(btn.dataset.tab));
  });

  document.getElementById("mics-product-form").addEventListener("submit", micsSaveProduct);
  document.getElementById("mics-product-image-input").addEventListener("change", micsHandleImageSelect);
  document.getElementById("mics-order-search-btn").addEventListener("click", micsSearchOrders);
  document.getElementById("mics-new-product-btn").addEventListener("click", () => micsOpenProductForm(null));
  document.getElementById("mics-cancel-product-btn").addEventListener("click", micsCloseProductForm);

  await micsCheckAdminSession();
});

/* --------------------------- Session gate ----------------------------- */
async function micsCheckAdminSession() {
  try {
    await micsApi("/admin/dashboard"); // will 401 if not an admin
    micsShowAdminPanel();
  } catch (err) {
    micsShowLoginScreen();
  }
}

function micsShowLoginScreen() {
  document.getElementById("mics-admin-login-screen").style.display = "block";
  document.getElementById("mics-admin-panel").style.display = "none";
}

function micsShowAdminPanel() {
  document.getElementById("mics-admin-login-screen").style.display = "none";
  document.getElementById("mics-admin-panel").style.display = "block";
  micsLoadDashboard();
  micsLoadCategoriesForAdmin();
}

async function micsAdminLogin(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-admin-login-error");
  errorEl.textContent = "";
  const username = document.getElementById("mics-admin-username").value.trim();
  const password = document.getElementById("mics-admin-password").value;
  try {
    await micsApi("/admin/login", { method: "POST", body: { username, password } });
    micsToast("Welcome back, admin.", "success");
    micsShowAdminPanel();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsAdminLogout() {
  try { await micsApi("/auth/logout", { method: "POST" }); } catch (e) { /* ignore */ }
  micsShowLoginScreen();
}

/* --------------------------- Tabs -------------------------------------- */
function micsSwitchTab(tabName) {
  document.querySelectorAll(".mics-admin-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  document.querySelectorAll(".mics-admin-tab-panel").forEach((p) => (p.style.display = p.id === `mics-tab-${tabName}` ? "block" : "none"));

  if (tabName === "products") micsLoadProducts();
  if (tabName === "orders") micsLoadOrders();
  if (tabName === "users") micsLoadUsers();
  if (tabName === "reviews") micsLoadReviews();
}

/* --------------------------- Dashboard --------------------------------- */
async function micsLoadDashboard() {
  const box = document.getElementById("mics-dashboard-stats");
  try {
    const data = await micsApi("/admin/dashboard");
    box.innerHTML = `
      <div class="mics-grid">
        <div class="mics-card"><h3>${data.total_products}</h3><p>Total Products</p></div>
        <div class="mics-card"><h3>${data.total_users}</h3><p>Total Users</p></div>
        <div class="mics-card"><h3>${data.total_orders}</h3><p>Total Orders</p></div>
        <div class="mics-card"><h3>₹${Number(data.total_revenue).toLocaleString("en-IN")}</h3><p>Revenue (Paid Orders)</p></div>
        <div class="mics-card"><h3>${data.low_stock_count}</h3><p>Low Stock Products (&le;5)</p></div>
      </div>
      <h3 style="color:var(--navy); margin-top:20px;">Recent Orders</h3>
      <table class="mics-table">
        <thead><tr><th>Order #</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>
          ${data.recent_orders.map((o) => `
            <tr><td>${o.order_number}</td><td>₹${Number(o.total_amount).toLocaleString("en-IN")}</td>
                <td>${o.order_status}</td><td>${new Date(o.created_at).toLocaleDateString()}</td></tr>
          `).join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

/* --------------------------- Products (CRUD) ---------------------------- */
async function micsLoadCategoriesForAdmin() {
  try {
    const data = await micsApi("/categories");
    micsAdminCategories = data.categories;
    const select = document.getElementById("mics-product-category");
    select.innerHTML = micsAdminCategories.map((c) => `<option value="${c.category_id}">${c.category_name}</option>`).join("");
  } catch (err) { /* silent */ }
}

async function micsLoadProducts() {
  const box = document.getElementById("mics-products-list");
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi("/products?per_page=48");
    box.innerHTML = `
      <table class="mics-table">
        <thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
        <tbody>
          ${data.products.map((p) => `
            <tr>
              <td><img src="${p.image_file}" style="width:40px; height:40px; object-fit:contain;"></td>
              <td>${p.product_name}</td>
              <td>${p.category_name}</td>
              <td>₹${Number(p.price).toLocaleString("en-IN")}</td>
              <td>${p.stock_qty}</td>
              <td>
                <button class="mics-btn mics-btn-outline" onclick='micsOpenProductForm(${JSON.stringify(p)})'>Edit</button>
                <button class="mics-btn mics-btn-danger" onclick="micsDeleteProduct(${p.product_id})">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

let micsEditingProductId = null;
let micsPendingImageFile = null;

function micsOpenProductForm(product) {
  document.getElementById("mics-product-form-panel").style.display = "block";
  micsEditingProductId = product ? product.product_id : null;
  micsPendingImageFile = null;

  document.getElementById("mics-product-form-title").textContent = product ? "Edit Product" : "Add New Product";
  document.getElementById("mics-product-name").value = product ? product.product_name : "";
  document.getElementById("mics-product-brand").value = product ? product.brand || "" : "";
  document.getElementById("mics-product-description").value = product ? product.description || "" : "";
  document.getElementById("mics-product-price").value = product ? product.price : "";
  document.getElementById("mics-product-mrp").value = product ? product.mrp : "";
  document.getElementById("mics-product-discount").value = product ? product.discount_percent : 0;
  document.getElementById("mics-product-stock").value = product ? product.stock_qty : 25;
  document.getElementById("mics-product-image-file").value = product ? product.image_file : "";
  if (product) document.getElementById("mics-product-category").value = product.category_id;
  document.getElementById("mics-product-featured").checked = product ? !!product.is_featured : false;
  document.getElementById("mics-product-new").checked = product ? !!product.is_new_arrival : false;
  document.getElementById("mics-product-trending").checked = product ? !!product.is_trending : false;
  document.getElementById("mics-product-bestseller").checked = product ? !!product.is_bestseller : false;
  document.getElementById("mics-product-form-panel").scrollIntoView({ behavior: "smooth" });
}

function micsCloseProductForm() {
  document.getElementById("mics-product-form-panel").style.display = "none";
  document.getElementById("mics-product-form").reset();
  micsEditingProductId = null;
}

function micsHandleImageSelect(e) {
  const file = e.target.files[0];
  if (file) micsPendingImageFile = file;
}

async function micsSaveProduct(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-product-error");
  errorEl.textContent = "";

  let imageFile = document.getElementById("mics-product-image-file").value.trim();

  try {
    if (micsPendingImageFile) {
      const base64 = await micsFileToBase64(micsPendingImageFile);
      const uploadResult = await micsApi("/admin/upload-image", {
        method: "POST",
        body: { image_base64: base64, filename: micsPendingImageFile.name },
      });
      imageFile = uploadResult.image_file;
    }
    if (!imageFile) {
      errorEl.textContent = "Please provide an image filename or upload a file.";
      return;
    }

    const payload = {
      category_id: parseInt(document.getElementById("mics-product-category").value, 10),
      product_name: document.getElementById("mics-product-name").value.trim(),
      brand: document.getElementById("mics-product-brand").value.trim(),
      description: document.getElementById("mics-product-description").value.trim(),
      price: parseFloat(document.getElementById("mics-product-price").value),
      mrp: parseFloat(document.getElementById("mics-product-mrp").value),
      discount_percent: parseInt(document.getElementById("mics-product-discount").value || 0, 10),
      stock_qty: parseInt(document.getElementById("mics-product-stock").value || 0, 10),
      image_file: imageFile,
      is_featured: document.getElementById("mics-product-featured").checked,
      is_new_arrival: document.getElementById("mics-product-new").checked,
      is_trending: document.getElementById("mics-product-trending").checked,
      is_bestseller: document.getElementById("mics-product-bestseller").checked,
    };

    if (micsEditingProductId) {
      await micsApi(`/admin/products/${micsEditingProductId}`, { method: "PUT", body: payload });
      micsToast("Product updated.", "success");
    } else {
      await micsApi("/admin/products", { method: "POST", body: payload });
      micsToast("Product added.", "success");
    }
    micsCloseProductForm();
    micsLoadProducts();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

function micsFileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function micsDeleteProduct(productId) {
  if (!confirm("Delete this product? This cannot be undone.")) return;
  try {
    await micsApi(`/admin/products/${productId}`, { method: "DELETE" });
    micsToast("Product deleted.", "success");
    micsLoadProducts();
  } catch (err) {
    micsToast(err.message, "error");
  }
}

/* --------------------------- Orders ------------------------------------- */
async function micsLoadOrders() {
  const box = document.getElementById("mics-orders-list");
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi("/admin/orders");
    micsRenderAdminOrders(data.orders, box);
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

async function micsSearchOrders() {
  const q = document.getElementById("mics-order-search-input").value.trim();
  const box = document.getElementById("mics-orders-list");
  if (!q) { micsLoadOrders(); return; }
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi(`/admin/orders/search?q=${encodeURIComponent(q)}`);
    micsRenderAdminOrders(data.orders, box);
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

const ORDER_STATUSES = ["PLACED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

function micsRenderAdminOrders(orders, box) {
  if (!orders.length) { box.innerHTML = `<p>No orders found.</p>`; return; }
  box.innerHTML = `
    <table class="mics-table">
      <thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Update</th></tr></thead>
      <tbody>
        ${orders.map((o) => `
          <tr>
            <td>${o.order_number}</td>
            <td>${o.first_name} ${o.last_name || ""}<br><span style="font-size:12px; color:#777;">${o.email}</span></td>
            <td>₹${Number(o.total_amount).toLocaleString("en-IN")}</td>
            <td>${o.payment_method} (${o.payment_status})</td>
            <td>${o.order_status}</td>
            <td>
              <select id="mics-status-select-${o.order_id}">
                ${ORDER_STATUSES.map((s) => `<option value="${s}" ${s === o.order_status ? "selected" : ""}>${s}</option>`).join("")}
              </select>
              <button class="mics-btn mics-btn-outline" onclick="micsUpdateOrderStatus(${o.order_id})">Update</button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

async function micsUpdateOrderStatus(orderId) {
  const newStatus = document.getElementById(`mics-status-select-${orderId}`).value;
  try {
    await micsApi(`/admin/orders/${orderId}/status`, { method: "PUT", body: { order_status: newStatus } });
    micsToast("Order status updated.", "success");
  } catch (err) {
    micsToast(err.message, "error");
  }
}

/* --------------------------- Users --------------------------------------- */
async function micsLoadUsers() {
  const box = document.getElementById("mics-users-list");
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi("/admin/users");
    box.innerHTML = `
      <table class="mics-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Joined</th></tr></thead>
        <tbody>
          ${data.users.map((u) => `
            <tr><td>${u.first_name} ${u.last_name || ""}</td><td>${u.email}</td><td>${u.phone || ""}</td>
                <td>${u.city || ""}</td><td>${new Date(u.created_at).toLocaleDateString()}</td></tr>
          `).join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

/* --------------------------- Reviews -------------------------------------- */
async function micsLoadReviews() {
  const box = document.getElementById("mics-reviews-list");
  box.innerHTML = `<div class="mics-spinner"></div>`;
  try {
    const data = await micsApi("/admin/reviews");
    box.innerHTML = `
      <table class="mics-table">
        <thead><tr><th>Product</th><th>Customer</th><th>Rating</th><th>Comment</th><th>Actions</th></tr></thead>
        <tbody>
          ${data.reviews.map((r) => `
            <tr>
              <td>${r.product_name}</td>
              <td>${r.first_name} ${r.last_name || ""}</td>
              <td>${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</td>
              <td>${r.title ? `<b>${r.title}</b><br>` : ""}${r.comment || ""}</td>
              <td><button class="mics-btn mics-btn-danger" onclick="micsDeleteReview(${r.review_id})">Delete</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

async function micsDeleteReview(reviewId) {
  if (!confirm("Delete this review?")) return;
  try {
    await micsApi(`/admin/reviews/${reviewId}`, { method: "DELETE" });
    micsToast("Review deleted.", "success");
    micsLoadReviews();
  } catch (err) {
    micsToast(err.message, "error");
  }
}
