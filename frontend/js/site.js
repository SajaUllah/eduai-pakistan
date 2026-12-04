/* ==========================================================================
   EduAI Pakistan - landing page behaviour
   ========================================================================== */

(() => {
  const header = document.getElementById("siteHeader");
  const toggle = document.getElementById("navToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  const year = document.getElementById("footerYear");

  if (year) year.textContent = new Date().getFullYear();

  const onScroll = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 18);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && mobileMenu) {
    const closeMenu = () => {
      mobileMenu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = "☰";
    };
    toggle.addEventListener("click", () => {
      const open = mobileMenu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.innerHTML = open ? "✕" : "☰";
    });
    mobileMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("click", (event) => {
      if (!mobileMenu.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  // Gentle reveal-on-scroll for the main sections.
  const targets = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    targets.forEach((target) => observer.observe(target));
  } else {
    targets.forEach((target) => target.classList.add("visible"));
  }

  // Keep only one FAQ answer open at a time.
  const faqItems = Array.from(document.querySelectorAll(".lp-faq details"));
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });

  // If the visitor already has a session, point the primary CTA at the app.
  if (window.API) {
    API.session()
      .then(({ user }) => {
        if (!user) return;
        document.querySelectorAll("[data-auth-actions]").forEach((slot) => {
          const mobile = slot.dataset.authActions === "mobile";
          slot.innerHTML = mobile
            ? `<a class="btn btn-outline btn-block" href="/dashboard">Dashboard</a>
               <a class="btn btn-primary btn-block" href="/tutor">Continue with ${UI.escapeHtml(user.name.split(" ")[0])} →</a>`
            : `<a class="btn btn-outline" href="/dashboard">Dashboard</a>
               <a class="btn btn-primary" href="/tutor">Continue learning <span aria-hidden="true">→</span></a>`;
        });
      })
      .catch(() => {
        /* Visitor is signed out, or the server is offline. Keep the static CTA. */
      });
  }
})();
