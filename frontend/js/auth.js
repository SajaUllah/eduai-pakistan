/* ==========================================================================
   EduAI Pakistan - shared authentication page helpers
   ========================================================================== */

const AuthUI = (() => {
  function bindPasswordToggles(root = document) {
    root.querySelectorAll("[data-toggle-password]").forEach((button) => {
      button.addEventListener("click", () => {
        const wrap = button.closest(".password-wrap");
        const input = wrap && wrap.querySelector("input");
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        button.textContent = show ? "🙈" : "👁";
        button.setAttribute("aria-label", show ? "Hide password" : "Show password");
      });
    });
  }

  function showError(element, message) {
    if (!element) return;
    element.textContent = message;
    element.classList.add("show");
  }

  function hideError(element) {
    if (!element) return;
    element.classList.remove("show");
    element.textContent = "";
  }

  function nextUrl() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") || "";
    if (next.startsWith("/") && !next.startsWith("//")) return next;
    return "dashboard.html";
  }

  function goToApp() {
    window.location.replace(nextUrl());
  }

  async function redirectIfSignedIn() {
    try {
      const { user } = await API.session();
      if (!user) return false;
      goToApp();
      return true;
    } catch (error) {
      return false;
    }
  }

  return { bindPasswordToggles, showError, hideError, nextUrl, goToApp, redirectIfSignedIn };
})();

window.AuthUI = AuthUI;
