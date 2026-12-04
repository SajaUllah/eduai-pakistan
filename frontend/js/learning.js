/* ==========================================================================
   EduAI Pakistan - learning path
   ========================================================================== */

(async () => {
  const user = await Shell.ready;
  if (!user) return;

  const $ = UI.$;
  const grid = $("#moduleGrid");
  const filters = $("#filters");
  const filterHint = $("#filterHint");
  const progressRing = $("#progressRing");
  const progressPercent = $("#progressPercent");
  const completedPill = $("#completedPill");
  const remainingPill = $("#remainingPill");
  const hoursPill = $("#hoursPill");
  const heroTitle = $("#heroTitle");
  const heroText = $("#heroText");
  const continueBtn = $("#continueBtn");

  const state = {
    modules: [],
    completed: 0,
    total: 0,
    percent: 0,
    filter: "all",
    busy: new Set(),
  };

  const filterLabels = {
    all: "Showing every module",
    open: "Showing modules still to do",
    done: "Showing completed modules",
  };

  document.title = "Learning Path — EduAI Pakistan";

  /* ------------------------------------------------------------------- paint */

  function totalHours(list) {
    return list.reduce((sum, module) => sum + Number(module.hours || 0), 0);
  }

  function paintSummary() {
    const done = state.modules.filter((module) => module.completed);
    const next = state.modules.find((module) => !module.completed);
    const doneHours = totalHours(done);
    const allHours = totalHours(state.modules);

    progressRing.style.setProperty("--pct", state.percent);
    progressPercent.textContent = `${state.percent}%`;
    completedPill.textContent = `${state.completed} completed`;
    remainingPill.textContent = `${state.total - state.completed} to go`;
    hoursPill.textContent = `${doneHours}h of ${allHours}h`;

    if (!state.total) {
      heroTitle.textContent = "Your path is loading";
      heroText.textContent = "We are preparing your modules.";
    } else if (state.percent === 100) {
      heroTitle.textContent = "Path complete — outstanding work";
      heroText.textContent = "You have completed every module. Revisit any topic to keep it fresh before an exam.";
    } else if (state.percent >= 50) {
      heroTitle.textContent = "You are past the halfway mark";
      heroText.textContent = next
        ? `Next up: ${next.title}. One focused session is enough to keep the momentum going.`
        : "Pick a module and keep building.";
    } else if (state.completed > 0) {
      heroTitle.textContent = "A solid start — keep going";
      heroText.textContent = next
        ? `Your next module is ${next.title}. Work through the lessons, then mark it complete.`
        : "Choose your next module below.";
    } else {
      heroTitle.textContent = "Your path starts here";
      heroText.textContent = "Work through each module in order, or jump straight to the topic you need for tomorrow’s class.";
    }

    if (next) {
      continueBtn.textContent = "Continue learning";
      continueBtn.href = `#module-${next.id}`;
    } else {
      continueBtn.textContent = "Review modules";
      continueBtn.href = "#modules";
    }
  }

  function visibleModules() {
    if (state.filter === "open") return state.modules.filter((module) => !module.completed);
    if (state.filter === "done") return state.modules.filter((module) => module.completed);
    return state.modules;
  }

  function moduleMarkup(module) {
    const lessons = (module.lessons || [])
      .map((lesson) => `<div class="lesson">${UI.escapeHtml(lesson)}</div>`)
      .join("");
    const skills = (module.skills || [])
      .map((skill) => `<span>${UI.escapeHtml(skill)}</span>`)
      .join("");
    const busy = state.busy.has(module.id);

    return `<article class="panel module-card ${module.completed ? "completed" : ""}"
              id="module-${UI.escapeHtml(module.id)}" data-module="${UI.escapeHtml(module.id)}">
      <div class="module-top">
        <span class="module-icon ${UI.escapeHtml(module.color || "blue")}">${UI.escapeHtml(module.icon || "✦")}</span>
        <div class="module-title">
          <h3>${UI.escapeHtml(module.title)}</h3>
          <p>${UI.escapeHtml(module.level)} · ${module.hours} hours</p>
        </div>
        ${module.completed ? `<span class="pill green">✓ Done</span>` : ""}
      </div>
      <p class="module-desc">${UI.escapeHtml(module.description)}</p>
      <div class="module-meta">
        <span>▤ ${(module.lessons || []).length} lessons</span>
        ${skills}
      </div>
      <div class="module-lessons">${lessons}</div>
      <div class="module-footer">
        <div class="module-progress">
          <small>${module.completed ? "Completed" : "Not started"}</small>
          <div class="progress"><div class="progress-fill" style="width:${module.completed ? 100 : 0}%"></div></div>
        </div>
        <div class="module-actions">
          <button class="btn ${module.completed ? "btn-outline" : "btn-primary"} btn-sm"
                  type="button" data-complete="${UI.escapeHtml(module.id)}"
                  data-next="${module.completed ? "false" : "true"}"
                  ${busy ? "disabled" : ""}>
            ${busy ? "Saving…" : module.completed ? "Undo" : "Mark complete"}
          </button>
        </div>
      </div>
    </article>`;
  }

  function render() {
    paintSummary();
    filterHint.textContent = filterLabels[state.filter] || filterLabels.all;
    filters.querySelectorAll("[data-filter]").forEach((button) => {
      button.classList.toggle("active", button.dataset.filter === state.filter);
    });

    const modules = visibleModules();
    if (!modules.length) {
      const message = state.filter === "done"
        ? "Complete a module and it will appear here."
        : state.filter === "open"
          ? "Every module is complete. Excellent work!"
          : "No learning modules are available right now.";
      grid.innerHTML = `<div class="panel panel-empty" style="grid-column:1/-1;"><strong>${
        state.filter === "done" ? "No completed modules yet" : "Nothing here yet"
      }</strong>${message}</div>`;
      return;
    }

    grid.innerHTML = modules.map(moduleMarkup).join("");
  }

  function highlightModule(id) {
    const card = document.getElementById(`module-${id}`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.remove("highlight");
    void card.offsetWidth;
    card.classList.add("highlight");
    setTimeout(() => card.classList.remove("highlight"), 2200);
  }

  /* ------------------------------------------------------------------ actions */

  async function toggleModule(id, completed) {
    if (state.busy.has(id)) return;
    state.busy.add(id);
    render();

    try {
      const response = await API.completeModule(id, completed);
      Object.assign(state, {
        modules: response.modules || [],
        completed: response.completed || 0,
        total: response.total || 0,
        percent: response.percent || 0,
      });
      state.busy.delete(id);
      render();
      const module = state.modules.find((item) => item.id === id);
      UI.toast(
        completed
          ? `${module ? module.title : "Module"} marked complete. Progress saved.`
          : "Module moved back to your to-do list.",
        "success",
        2600
      );
      if (completed) Shell.refreshUser();
    } catch (error) {
      state.busy.delete(id);
      render();
      UI.toast(error.message || "Could not save your progress.", "error");
    }
  }

  /* -------------------------------------------------------------------- bind */

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    state.filter = button.dataset.filter;
    render();
  });

  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-complete]");
    if (!button) return;
    toggleModule(button.dataset.complete, button.dataset.next === "true");
  });

  window.addEventListener("hashchange", () => {
    const id = window.location.hash.replace(/^#module-/, "");
    if (id && id !== window.location.hash) {
      state.filter = "all";
      render();
      setTimeout(() => highlightModule(id), 80);
    }
  });

  /* -------------------------------------------------------------------- boot */

  try {
    const response = await API.learning();
    Object.assign(state, {
      modules: response.modules || [],
      completed: response.completed || 0,
      total: response.total || 0,
      percent: response.percent || 0,
    });
    render();

    const hash = window.location.hash;
    if (hash.startsWith("#module-")) {
      highlightModule(hash.replace("#module-", ""));
    }
  } catch (error) {
    grid.innerHTML = `<div class="panel panel-empty" style="grid-column:1/-1;"><strong>Could not load the learning path</strong>Make sure the server is running, then refresh the page.</div>`;
    UI.toast(error.message || "Could not load your learning path.", "error", 6000);
  }
})();
