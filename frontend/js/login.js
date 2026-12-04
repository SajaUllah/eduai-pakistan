/* ==========================================================================
   EduAI Pakistan - sign in page
   ========================================================================== */

(() => {
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const remember = document.getElementById("remember");
  const button = document.getElementById("loginBtn");
  const errorBox = document.getElementById("formError");
  const demoButton = document.getElementById("demoBtn");
  const forgotLink = document.getElementById("forgotLink");

  AuthUI.bindPasswordToggles();
  AuthUI.redirectIfSignedIn();

  try {
    const savedEmail = localStorage.getItem("eduai_email");
    if (savedEmail) {
      emailInput.value = savedEmail;
      remember.checked = true;
      passwordInput.focus();
    }
  } catch (_) {
    /* Storage may be blocked; the form still works. */
  }

  function submit() {
    form.requestSubmit();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    AuthUI.hideError(errorBox);

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email) {
      AuthUI.showError(errorBox, "Please enter your email address.");
      emailInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      AuthUI.showError(errorBox, "That email address does not look right.");
      emailInput.focus();
      return;
    }
    if (!password) {
      AuthUI.showError(errorBox, "Please enter your password.");
      passwordInput.focus();
      return;
    }

    UI.setBusy(button, true, "Signing in…");
    try {
      await API.login(email, password);
      try {
        if (remember.checked) localStorage.setItem("eduai_email", email);
        else localStorage.removeItem("eduai_email");
      } catch (_) {
        /* Ignore storage errors. */
      }
      UI.toast("Signed in. Loading your dashboard…", "success", 1600);
      setTimeout(AuthUI.goToApp, 280);
    } catch (error) {
      AuthUI.showError(errorBox, error.message || "Could not sign you in.");
      UI.setBusy(button, false);
      passwordInput.select();
    }
  });

  if (demoButton) {
    demoButton.addEventListener("click", () => {
      emailInput.value = "demo@eduai.pk";
      passwordInput.value = "demo12345";
      remember.checked = true;
      AuthUI.hideError(errorBox);
      demoButton.textContent = "Signing in…";
      demoButton.disabled = true;
      submit();
    });
  }

  if (forgotLink) {
    forgotLink.addEventListener("click", (event) => {
      event.preventDefault();
      UI.toast(
        "Password reset is not available in this local demo. Use the demo account or create a new account.",
        "info",
        6000
      );
    });
  }
})();
