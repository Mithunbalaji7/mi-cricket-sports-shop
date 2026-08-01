/* =====================================================================
   shop.js
   -------
   Shared by index.html (home sections: featured / new arrivals /
   trending / best sellers / countdown / newsletter / FAQ / reviews)
   AND shop.html (full catalog: search / filter / sort / categories /
   pagination / recommended / recently viewed). Every loader checks
   that its target element exists before touching it, so either page
   can include only the sections it needs.
   ===================================================================== */

let micsCurrentPage = 1;

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader(document.body.dataset.navActive || "home");
  micsRenderFooter();

  micsStartCountdown();
  micsLoadSectionGrid("mics-featured-grid", { featured: "1", per_page: "4" });
  micsLoadSectionGrid("mics-newarrival-grid", { new_arrival: "1", per_page: "4" });
  micsLoadSectionGrid("mics-trending-grid", { trending: "1", per_page: "4" });
  micsLoadSectionGrid("mics-bestseller-grid", { bestseller: "1", per_page: "4" });
  micsLoadCategories();
  micsLoadCatalog();
  micsLoadRecommended();
  micsRenderRecentlyViewed();
  micsLoadRecentReviews();
  micsInitFaq();

  const applyBtn = document.getElementById("mics-apply-filters");
  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      micsCurrentPage = 1;
      micsLoadCatalog();
    });
  }
  const searchInput = document.getElementById("mics-search-input");
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { micsCurrentPage = 1; micsLoadCatalog(); }
    });
  }

  const newsletterForm = document.getElementById("mics-newsletter-form");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("mics-newsletter-email").value;
      try {
        await micsSubscribeNewsletter(email);
        micsToast("Subscribed! Thanks for joining.", "success");
        e.target.reset();
      } catch (err) {
        micsToast(err.message, "error");
      }
    });
  }
});

/* --------------------------- Countdown timer ------------------------------ */
function micsStartCountdown() {
  if (!document.getElementById("cd-hours")) return;
  // Counts down to midnight local time, resets automatically every day.
  function tick() {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const diff = Math.max(midnight - now, 0);
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    document.getElementById("cd-hours").textContent = String(hours).padStart(2, "0");
    document.getElementById("cd-minutes").textContent = String(minutes).padStart(2, "0");
    document.getElementById("cd-seconds").textContent = String(seconds).padStart(2, "0");
  }
  tick();
  setInterval(tick, 1000);
}

/* --------------------------- Section grids (featured/new/etc) ------------- */
async function micsLoadSectionGrid(gridId, params) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  try {
    const query = new URLSearchParams(params).toString();
    const data = await micsApi("/products?" + query);
    if (!data.products.length) {
      grid.innerHTML = `<p style="color:#777;">Nothing here yet.</p>`;
      return;
    }
    grid.innerHTML = data.products.map(micsProductCard).join("");
  } catch (err) {
    grid.innerHTML = `<p style="color:#777;">Could not load products (${err.message}). Is the backend running?</p>`;
  }
}

/* --------------------------- Categories dropdown --------------------------- */
async function micsLoadCategories() {
  const select = document.getElementById("mics-category-select");
  if (!select) return;
  try {
    const data = await micsApi("/categories");
    data.categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.slug;
      opt.textContent = c.category_name;
      select.appendChild(opt);
    });
  } catch (err) { /* silent */ }
}

/* --------------------------- Full catalog ---------------------------------- */
async function micsLoadCatalog() {
  const grid = document.getElementById("mics-catalog-grid");
  if (!grid) return;
  grid.innerHTML = `<div class="mics-spinner"></div>`;

  const searchEl = document.getElementById("mics-search-input");
  const categoryEl = document.getElementById("mics-category-select");
  const minEl = document.getElementById("mics-min-price");
  const maxEl = document.getElementById("mics-max-price");
  const sortEl = document.getElementById("mics-sort-select");

  const params = {
    search: searchEl ? searchEl.value.trim() : "",
    category: categoryEl ? categoryEl.value : "",
    min_price: minEl ? minEl.value : "",
    max_price: maxEl ? maxEl.value : "",
    sort: sortEl ? sortEl.value : "newest",
    page: micsCurrentPage,
    per_page: 8,
  };
  Object.keys(params).forEach((k) => { if (!params[k]) delete params[k]; });

  try {
    const query = new URLSearchParams(params).toString();
    const data = await micsApi("/products?" + query);
    grid.innerHTML = data.products.length
      ? data.products.map(micsProductCard).join("")
      : `<p style="color:#777;">No products match your filters.</p>`;
    micsRenderPagination(data.page, data.total_pages);
  } catch (err) {
    grid.innerHTML = `<p style="color:#777;">Could not load products (${err.message}). Is the backend running?</p>`;
  }
}

function micsRenderPagination(page, totalPages) {
  const el = document.getElementById("mics-pagination");
  if (!el) return;
  if (totalPages <= 1) { el.innerHTML = ""; return; }
  let html = "";
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="${i === page ? 'active' : ''}" onclick="micsGoToPage(${i})">${i}</button>`;
  }
  el.innerHTML = html;
}

function micsGoToPage(page) {
  micsCurrentPage = page;
  micsLoadCatalog();
  const grid = document.getElementById("mics-catalog-grid");
  if (grid) grid.scrollIntoView({ behavior: "smooth" });
}

/* --------------------------- Recommended ------------------------------------ */
async function micsLoadRecommended() {
  const grid = document.getElementById("mics-recommended-grid");
  if (!grid) return;
  try {
    const data = await micsApi("/recommended");
    grid.innerHTML = data.products.length
      ? data.products.map(micsProductCard).join("")
      : `<p style="color:#777;">No recommendations yet.</p>`;
  } catch (err) {
    grid.innerHTML = `<p style="color:#777;">Could not load recommendations.</p>`;
  }
}

/* --------------------------- Recently viewed --------------------------------- */
function micsRenderRecentlyViewed() {
  const grid = document.getElementById("mics-recent-grid");
  const empty = document.getElementById("mics-recent-empty");
  if (!grid) return;
  const list = micsGetRecentlyViewed();
  if (!list.length) { if (empty) empty.style.display = "block"; return; }
  grid.innerHTML = list.map(micsProductCard).join("");
}

/* --------------------------- Customer reviews -------------------------------- */
async function micsLoadRecentReviews() {
  const grid = document.getElementById("mics-reviews-grid");
  const empty = document.getElementById("mics-reviews-empty");
  if (!grid) return;
  try {
    const data = await micsApi("/reviews/recent");
    if (!data.reviews.length) { if (empty) empty.style.display = "block"; return; }
    grid.innerHTML = data.reviews.map((r) => `
      <div class="mics-card">
        <div style="color:#f5a623; font-size:16px;">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
        <p style="font-weight:bold; margin:6px 0 2px; color:#222;">${r.title || "Verified Purchase"}</p>
        <p style="font-size:13px; color:#444;">"${(r.comment || "").slice(0, 140)}"</p>
        <p style="font-size:12px; color:#777;">— ${r.first_name}, on ${r.product_name}</p>
      </div>
    `).join("");
  } catch (err) {
    if (empty) empty.style.display = "block";
  }
}

/* --------------------------- FAQ accordion ------------------------------------ */
function micsInitFaq() {
  document.querySelectorAll(".mics-faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const answer = btn.nextElementSibling;
      answer.style.display = answer.style.display === "block" ? "none" : "block";
    });
  });
}
