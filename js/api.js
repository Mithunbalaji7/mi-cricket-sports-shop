/* =====================================================================
   api.js
   ------
   Thin fetch() wrapper for talking to the Python backend, plus the
   toast notification helper used across every page. No jQuery, no
   framework -- plain fetch + DOM APIs only.
   ===================================================================== */

const MICS_API_BASE = "/api";

/**
 * Call the JSON API. Automatically sends/receives cookies (session +
 * guest cart id) and throws an Error with the backend's message on
 * any non-2xx response.
 */
async function micsApi(path, options = {}) {
  const opts = {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  };
  if (options.body !== undefined) opts.body = JSON.stringify(options.body);

  const res = await fetch(MICS_API_BASE + path, opts);
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    data = {};
  }
  if (!res.ok) {
    const message = data.error || "Something went wrong. Please try again.";
    throw new Error(message);
  }
  return data;
}

/* ------------------------- Toast notifications ------------------------ */
function micsToast(message, type = "info") {
  let container = document.getElementById("mics-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "mics-toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `mics-toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

/* ------------------------- Newsletter ---------------------------------- */
async function micsSubscribeNewsletter(email) {
  return micsApi("/newsletter", { method: "POST", body: { email } });
}

/* ------------------------- Contact form --------------------------------- */
async function micsSubmitContact(payload) {
  return micsApi("/contact", { method: "POST", body: payload });
}

/* ------------------------- Coupon validation ------------------------------ */
async function micsValidateCoupon(code, subtotal) {
  return micsApi("/coupon/validate", { method: "POST", body: { code, subtotal } });
}
