/* ==========================================================================
   EduAI Pakistan - authenticated application shell (sidebar + topbar)
   ========================================================================== */

const Shell = (() => {
  const pageMeta = {
    dashboard: { title: "Dashboard", sub: "Your study overview for today" },
    tutor: { title: "AI Tutor", sub: "Ask anything from your syllabus" },
    homework: { title: "Homework Assistant", sub: "Step-by-step solutions in seconds" },
    learning: { title: "Learning Path", sub: "Structured modules for your degree" },
    exam: { title: "Mock Tests", sub: "Timed practice built for Pakistani exams" },
    analytics: { title: "Analytics", sub: "See how your study habits are improving" },
  };

  const navGroups = [
    {
      label: "Workspace",
      items: [
        { key: "dashboard", href: "dashboard.html", label: "Dashboard", icon: "dashboard" },
        { key: "tutor", href: "tutor.html", label: "AI Tutor", icon: "tutor", badge: "AI" },
        { key: "homework", href: "homework.html", label: "Homework", icon: "homework" },
      ],
    },
    {
      label: "Study",
      items: [
        { key: "learning", href: "learning.html", label: "Learning Path", icon: "learning" },
        { key: "exam", href: "exam.html", label: "Mock Tests", icon: "exam" },
        { key: "analytics", href: "analytics.html", label: "Analytics", icon: "analytics" },
      ],
    },
  ];

  const icons = {
    dashboard:
      '<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>',
    tutor:
      '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/><path d="M5 16l.7 1.8L7.5 18.5l-1.8.7L5 21l-.7-1.8L2.5 18.5l1.8-.7L5 16Z"/>',
    homework:
      '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5A2.5 2.5 0 0 0 17.5 16H4V5.5Z"/><path d="M4 16v4.5A1.5 1.5 0 0 0 5.5 22H20"/><path d="M8 7h8M8 11h5"/>',
    learning:
      '<path d="M12 6.5C10 5 7.6 4.4 5 5v13c2.6-.6 5 0 7 1.5 2-1.5 4.4-2.1 7-1.5V5c-2.6-.6-5 0-7 1.5Z"/><path d="M12 6.5V19"/>',
    exam:
      '<path d="M9 3h6v3H9z"/><path d="M8 4.5H6.5A2.5 2.5 0 0 0 4 7v12.5A2.5 2.5 0 0 0 6.5 22h11a2.5 2.5 0 0 0 2.5-2.5V7a2.5 2.5 0 0 0-2.5-2.5H16"/><path d="m8 13 2 2 5-5"/>',
    analytics:
      '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>',
    logout:
      '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/>',
    book:
      '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5A2.5 2.5 0 0 0 17.5 16H4V5.5Z"/><path d="M4 16v4.5A1.5 1.5 0 0 0 5.5 22H20"/>',
  };

  function icon(name, size = 16) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ""}</svg>`;
  }

  function brandMark() {
    return `<span class="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
        <path d="M4 6c2.7-1 5.3-.9 8 .3 2.7-1.2 5.3-1.3 8-.3v12c-2.7-1-5.3-.9-8 .3-2.7-1.2-5.3-1.3-8-.3V6Z"/>
        <path d="M12 6.3v12"/>
      </svg>
    </span>`;
  }

  const page = document.body.dataset.page || "dashboard";
  const meta = pageMeta[page] || pageMeta.dashboard;
  let user = null;
  let booted = false;

  function navMarkup() {
    return navGroups
      .map(
        (group) => `
        <div class="side-label">${group.label}</div>
        ${group.items
          .map(
            (item) => `
            <a class="side-link ${item.key === page ? "active" : ""}" href="${item.href}" ${
              item.key === page ? 'aria-current="page"' : ""
            }>
              <span class="side-icon">${icon(item.icon)}</span>
              <span>${item.label}</span>
              ${item.badge ? `<span class="side-badge">${item.badge}</span>` : ""}
            </a>`
          )
          .join("")}`
      )
      .join("");
  }

  function mount() {
    const sidebar = document.getElementById("sidebar");
    if (sidebar) {
      sidebar.innerHTML = `
        <div class="sidebar-head">
          <a class="brand" href="dashboard.html" aria-label="EduAI Pakistan dashboard">
            ${brandMark()}
            <span><span class="brand-name">EduAI</span><span class="brand-tag">Pakistan</span></span>
          </a>
          <button class="icon-btn sidebar-close" id="sidebarClose" type="button" aria-label="Close menu">✕</button>
        </div>
        <nav class="side-nav" aria-label="Main navigation">${navMarkup()}</nav>
        <div class="side-bottom">
          <div class="side-card">
            <div class="side-card-title" id="sidePlan">Free plan</div>
            <p id="planNote">Loading your plan…</p>
            <a class="btn btn-primary btn-block btn-sm" id="sideCta" href="tutor.html">New tutor chat</a>
          </div>
          <div class="side-user">
            <div class="avatar" id="sideAvatar">SU</div>
            <div class="user-meta">
              <strong id="sideName">Student</strong>
              <small id="sideEmail">…</small>
            </div>
            <button class="icon-btn logout-btn" id="logoutBtn" type="button" title="Sign out" aria-label="Sign out">
              ${icon("logout", 15)}
            </button>
          </div>
        </div>`;
    }

    const topbar = document.getElementById("topbar");
    if (topbar) {
      topbar.innerHTML = `
        <button class="mobile-menu" id="menuBtn" type="button" aria-label="Open menu" aria-controls="sidebar">☰</button>
        <div class="topbar-left">
          <div class="topbar-title">${meta.title}</div>
          <div class="topbar-sub">${meta.sub}</div>
        </div>
        <div class="topbar-actions">
          <span class="streak-pill" id="streakPill" title="Your current study streak">🔥 <span id="streakValue">0</span>-day streak</span>
          <a class="topbar-avatar" id="topbarAvatar" href="dashboard.html" title="Your profile" aria-label="Open dashboard">SU</a>
        </div>`;
    }

    ensureOverlay();
    bindLayout();
  }

  function ensureOverlay() {
    let overlay = document.getElementById("sidebarOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "sidebarOverlay";
      overlay.className = "sidebar-overlay";
      const shell = document.querySelector(".shell");
      if (shell) shell.appendChild(overlay);
    }
    overlay.addEventListener("click", closeSidebar);
  }

  function bindLayout() {
    const menuBtn = document.getElementById("menuBtn");
    const closeBtn = document.getElementById("sidebarClose");
    const logoutBtn = document.getElementById("logoutBtn");

    if (menuBtn) menuBtn.addEventListener("click", openSidebar);
    if (closeBtn) closeBtn.addEventListener("click", closeSidebar);
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        logoutBtn.disabled = true;
        try {
          await API.logout();
          window.location.replace("index.html");
        } catch (error) {
          logoutBtn.disabled = false;
          UI.toast(error.message, "error");
        }
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeSidebar();
    });

    document.querySelectorAll(".sidebar .side-link").forEach((link) => {
      link.addEventListener("click", closeSidebar);
    });
  }

  function openSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    if (sidebar) sidebar.classList.add("open");
    if (overlay) overlay.classList.add("show");
  }

  function closeSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    if (sidebar) sidebar.classList.remove("open");
    if (overlay) overlay.classList.remove("show");
  }

  function paintUser() {
    if (!user) return;
    const avatar = document.getElementById("sideAvatar");
    const name = document.getElementById("sideName");
    const email = document.getElementById("sideEmail");
    const plan = document.getElementById("sidePlan");
    const note = document.getElementById("planNote");
    const cta = document.getElementById("sideCta");
    const topAvatar = document.getElementById("topbarAvatar");
    const streakValue = document.getElementById("streakValue");

    if (avatar) avatar.textContent = user.initials;
    if (name) name.textContent = user.name;
    if (email) email.textContent = user.email;
    if (topAvatar) topAvatar.textContent = user.initials;
    if (streakValue) streakValue.textContent = user.streak;

    if (plan) {
      plan.textContent =
        user.plan === "Free" ? "Free plan" : `${user.plan} plan`;
    }
    if (note && cta) {
      if (user.sessions_left <= 0) {
        note.textContent =
          "Your free tutor chats are used up. Mock tests and homework are still unlimited.";
        cta.textContent = "Take a mock test";
        cta.href = "exam.html";
      } else if (user.sessions_left >= 9999) {
        note.textContent = "Unlimited tutor chats with your plan.";
        cta.textContent = "New tutor chat";
        cta.href = "tutor.html";
      } else {
        note.textContent = `${user.sessions_left} of ${user.sessions_limit} free tutor chats left.`;
        cta.textContent = "New tutor chat";
        cta.href = "tutor.html";
      }
    }

    const streakPill = document.getElementById("streakPill");
    if (streakPill) {
      streakPill.title = `${user.streak}-day study streak. Keep it alive!`;
    }
  }

  async function boot() {
    mount();
    try {
      const response = await API.me();
      user = response.user;
      window.currentUser = user;
      paintUser();
    } catch (error) {
      if (error.status === 401) {
        const next = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.replace(`login.html?next=${next}`);
        return new Promise(() => {});
      }
      UI.toast(error.message || "Could not load your account.", "error", 6000);
    }
    booted = true;
    document.dispatchEvent(new CustomEvent("shell:ready", { detail: { user } }));
    return user;
  }

  async function refreshUser() {
    try {
      const response = await API.me();
      user = response.user;
      window.currentUser = user;
      paintUser();
      document.dispatchEvent(new CustomEvent("shell:user", { detail: { user } }));
      return user;
    } catch (error) {
      if (error.status !== 401) {
        UI.toast(error.message || "Could not refresh your account.", "error");
      }
      return user;
    }
  }

  window.Shell = {
    page,
    get user() {
      return user;
    },
    get booted() {
      return booted;
    },
    ready: boot(),
    refreshUser,
    icon,
    closeSidebar,
  };

  return window.Shell;
})();

window.Shell = Shell;

