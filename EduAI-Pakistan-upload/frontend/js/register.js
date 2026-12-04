/* ==========================================================================
   EduAI Pakistan - registration page
   ========================================================================== */

(() => {
  const form = document.getElementById("registerForm");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const confirmInput = document.getElementById("confirm");
  const terms = document.getElementById("terms");
  const button = document.getElementById("registerBtn");
  const errorBox = document.getElementById("formError");
  const programmeGrid = document.getElementById("programmeGrid");
  const preparingFor = document.getElementById("preparingFor");
  const programmeHint = document.getElementById("programmeHint");
  const strengthLabel = document.getElementById("strengthLabel");
  const bars = [document.getElementById("bar1"), document.getElementById("bar2"), document.getElementById("bar3")];

  const programmeCopy = {
    BSCS: "BS Computer Science — programming, DSA, OS and databases.",
    BSAI: "BS Artificial Intelligence — Python, ML, neural networks and maths.",
    BSSE: "BS Software Engineering — SDLC, testing, web and OOP.",
    BSDS: "BS Data Science — statistics, SQL, Python and visualisation.",
  };

  AuthUI.bindPasswordToggles();
  AuthUI.redirectIfSignedIn();

  programmeGrid.addEventListener("click", (event) => {
    const clicked = event.target.closest("[data-programme]");
    if (!clicked) return;
    programmeGrid.querySelectorAll("[data-programme]").forEach((item) => {
      const active = item === clicked;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    preparingFor.value = clicked.dataset.programme;
    programmeHint.textContent = programmeCopy[clicked.dataset.programme] || "";
  });

  function scorePassword(value) {
    if (!value) return 0;
    let score = 0;
    if (value.length >= 8) score += 1;
    if (value.length >= 12) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;
    return Math.min(3, Math.ceil(score / 2));
  }

  function paintStrength() {
    const value = passwordInput.value;
    const score = scorePassword(value);
    const colors = ["#ff5d73", "#f5a623", "#12d18e"];
    const labels = ["Too short", "Weak", "Fair", "Strong"];
    bars.forEach((bar, index) => {
      if (!bar) return;
      bar.style.background = index < score ? colors[Math.max(0, score - 1)] : "#232c4b";
    });
    if (strengthLabel) {
      strengthLabel.textContent = value.length === 0
        ? "Min. 8 characters"
        : value.length < 8
          ? "Too short"
          : labels[score] || "Strong";
      strengthLabel.style.color = value.length >= 8 ? colors[Math.max(0, score - 1)] : "var(--muted-2)";
    }
  }

  passwordInput.addEventListener("input", paintStrength);
  paintStrength();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    AuthUI.hideError(errorBox);

    const name = nameInput.value.trim().replace(/\s+/g, " ");
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmation = confirmInput.value;

    if (name.length < 2) {
      AuthUI.showError(errorBox, "Please enter your full name.");
      nameInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      AuthUI.showError(errorBox, "Please enter a valid email address.");
      emailInput.focus();
      return;
    }
    if (password.length < 8) {
      AuthUI.showError(errorBox, "Password must be at least 8 characters long.");
      passwordInput.focus();
      return;
    }
    if (password !== confirmation) {
      AuthUI.showError(errorBox, "The two passwords do not match.");
      confirmInput.focus();
      return;
    }
    if (!terms.checked) {
      AuthUI.showError(errorBox, "Please tick the box to continue.");
      terms.focus();
      return;
    }

    UI.setBusy(button, true, "Creating your account…");
    try {
      await API.register({
        name,
        email,
        password,
        preparing_for: preparingFor.value,
      });
      UI.toast("Account created. Welcome to EduAI!", "success", 1800);
      setTimeout(AuthUI.goToApp, 320);
    } catch (error) {
      AuthUI.showError(errorBox, error.message || "Could not create your account.");
      UI.setBusy(button, false);
    }
  });
})();
