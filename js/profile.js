/* =====================================================================
   profile.js
   ----------
   Powers profile.html: view/edit profile + address, change password,
   and quick links to Order History / Wishlist.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  micsRenderHeader("profile");
  micsRenderFooter();
  await micsLoadProfile();

  document.getElementById("mics-profile-form").addEventListener("submit", micsSaveProfile);
  document.getElementById("mics-password-form").addEventListener("submit", micsChangePassword);
  document.getElementById("mics-logout-btn").addEventListener("click", micsLogout);
});

async function micsLoadProfile() {
  try {
    const data = await micsApi("/auth/profile");
    const u = data.user;
    document.getElementById("mics-first-name").value = u.first_name || "";
    document.getElementById("mics-last-name").value = u.last_name || "";
    document.getElementById("mics-email").value = u.email || "";
    document.getElementById("mics-phone").value = u.phone || "";
    document.getElementById("mics-address").value = u.address_line || "";
    document.getElementById("mics-city").value = u.city || "";
    document.getElementById("mics-state").value = u.state || "";
    document.getElementById("mics-pincode").value = u.pincode || "";
  } catch (err) {
    micsToast("Please log in to view your profile.", "error");
    setTimeout(() => { window.location.href = "login.html?redirect=profile.html"; }, 1200);
  }
}

async function micsSaveProfile(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-profile-error");
  errorEl.textContent = "";
  try {
    await micsApi("/auth/profile", {
      method: "PUT",
      body: {
        first_name: document.getElementById("mics-first-name").value.trim(),
        last_name: document.getElementById("mics-last-name").value.trim(),
        phone: document.getElementById("mics-phone").value.trim(),
        address_line: document.getElementById("mics-address").value.trim(),
        city: document.getElementById("mics-city").value.trim(),
        state: document.getElementById("mics-state").value.trim(),
        pincode: document.getElementById("mics-pincode").value.trim(),
      },
    });
    micsToast("Profile updated.", "success");
    micsRefreshAuthSlot();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsChangePassword(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-password-error");
  errorEl.textContent = "";
  const oldPassword = document.getElementById("mics-old-password").value;
  const newPassword = document.getElementById("mics-new-password").value;
  const confirmPassword = document.getElementById("mics-confirm-password").value;

  if (newPassword !== confirmPassword) {
    errorEl.textContent = "New passwords do not match.";
    return;
  }
  try {
    await micsApi("/auth/change-password", { method: "POST", body: { old_password: oldPassword, new_password: newPassword } });
    micsToast("Password changed successfully.", "success");
    e.target.reset();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsLogout() {
  try {
    await micsApi("/auth/logout", { method: "POST" });
  } catch (err) { /* ignore */ }
  window.location.href = "login.html";
}
