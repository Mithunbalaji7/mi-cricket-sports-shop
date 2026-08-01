/* =====================================================================
   auth.js
   -------
   Powers login.html (login + forgot/reset password) and register.html
   (registration). Session cookies are handled entirely by the backend
   (HttpOnly cookie set on login/register) -- this file just calls the
   API and redirects on success.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  micsRenderHeader();
  micsRenderFooter();

  const loginForm = document.getElementById("mics-login-form");
  if (loginForm) loginForm.addEventListener("submit", micsHandleLogin);

  const registerForm = document.getElementById("mics-register-form");
  if (registerForm) registerForm.addEventListener("submit", micsHandleRegister);

  const forgotLink = document.getElementById("mics-forgot-link");
  if (forgotLink) {
    forgotLink.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("mics-login-box").style.display = "none";
      document.getElementById("mics-forgot-box").style.display = "block";
    });
  }
  const backToLoginLink = document.getElementById("mics-back-to-login");
  if (backToLoginLink) {
    backToLoginLink.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("mics-forgot-box").style.display = "none";
      document.getElementById("mics-login-box").style.display = "block";
    });
  }

  const forgotForm = document.getElementById("mics-forgot-form");
  if (forgotForm) forgotForm.addEventListener("submit", micsHandleForgotPassword);

  const resetForm = document.getElementById("mics-reset-form");
  if (resetForm) resetForm.addEventListener("submit", micsHandleResetPassword);
});

function micsRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  return params.get("redirect") || "shop.html";
}

async function micsHandleLogin(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-login-error");
  errorEl.textContent = "";
  const email = document.getElementById("mics-login-email").value.trim();
  const password = document.getElementById("mics-login-password").value;
  try {
    await micsApi("/auth/login", { method: "POST", body: { email, password } });
    micsToast("Login successful!", "success");
    window.location.href = micsRedirectTarget();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsHandleRegister(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-register-error");
  errorEl.textContent = "";

  const password = document.getElementById("mics-register-password").value;
  const confirm = document.getElementById("mics-register-confirm").value;
  if (password !== confirm) {
    errorEl.textContent = "Passwords do not match.";
    return;
  }

  const payload = {
    first_name: document.getElementById("mics-register-firstname").value.trim(),
    last_name: document.getElementById("mics-register-lastname").value.trim(),
    email: document.getElementById("mics-register-email").value.trim(),
    phone: document.getElementById("mics-register-phone").value.trim(),
    password,
  };
  try {
    await micsApi("/auth/register", { method: "POST", body: payload });
    micsToast("Account created! Welcome.", "success");
    window.location.href = micsRedirectTarget();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsHandleForgotPassword(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-forgot-error");
  const resultBox = document.getElementById("mics-forgot-result");
  errorEl.textContent = "";
  resultBox.innerHTML = "";
  const email = document.getElementById("mics-forgot-email").value.trim();
  try {
    const data = await micsApi("/auth/forgot-password", { method: "POST", body: { email } });
    resultBox.innerHTML = `<p style="color:#155724; background:#d4edda; padding:10px; border-radius:6px;">${data.message}</p>`;
    if (data.reset_token) {
      // Dummy flow: no email is actually sent, so we surface the token
      // directly here (clearly marked as a demo token) and reveal the
      // reset form pre-filled with it.
      document.getElementById("mics-reset-token").value = data.reset_token;
      document.getElementById("mics-reset-box").style.display = "block";
      resultBox.innerHTML += `<p style="font-size:13px; color:#777;">Demo reset token: <code>${data.reset_token}</code> (in a real system this would be emailed, not shown here).</p>`;
    }
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function micsHandleResetPassword(e) {
  e.preventDefault();
  const errorEl = document.getElementById("mics-reset-error");
  errorEl.textContent = "";
  const token = document.getElementById("mics-reset-token").value.trim();
  const newPassword = document.getElementById("mics-reset-password").value;
  try {
    await micsApi("/auth/reset-password", { method: "POST", body: { reset_token: token, new_password: newPassword } });
    micsToast("Password reset! Please log in.", "success");
    document.getElementById("mics-forgot-box").style.display = "none";
    document.getElementById("mics-login-box").style.display = "block";
  } catch (err) {
    errorEl.textContent = err.message;
  }
}
