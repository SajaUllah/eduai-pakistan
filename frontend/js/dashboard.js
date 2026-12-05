/* ==========================================================================
   EduAI Pakistan - dashboard page
   ========================================================================== */

(async () => {
  const user = await Shell.ready;
  if (!user) return;

  const $ = UI.$;
  const greeting = $("#greeting");
  const sub = $("#dashboardSub");
  const taskList = $("#taskList");
  const taskForm = $("#taskForm");
  const taskInput = $("#taskInput");
  const taskAddBtn = $("#taskAddBtn");
  const taskProgress = $("#taskProgress");

  let state = null;
  let serverToday = new Date().toISOString().slice(0, 10);

  greeting.textContent = `${UI.greeting()}, ${user.name.split(" ")[0]}`;

  const longDate = (value) => {
    const date = UI.parseDate(value);
    if (!date) return "Today";
    return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  };

  try {
    state = await API.dashboard();
  } catch (error) {
    sub.textContent = "We couldn't load your dashboard right now. Refresh the page to try again.";
    UI.toast(error.message, "error", 6000);
    taskList.innerHTML = `<div class="empty"><strong>Could not load tasks</strong>Check that the server is running, then refresh.</div>`;
    return;
  }

  const { stats, tasks, weekly, learning, recent_chats: chats } = state;
  if (weekly && weekly.length) serverToday = weekly[weekly.length - 1].date;

  sub.textContent =
    stats.sessions_left > 0
      ? `You’re on a ${stats.streak}-day streak with ${stats.sessions_left} tutor ${UI.plural(stats.sessions_left, "chat")} left. Here’s your plan for today.`
      : `Your free tutor chats are used up, but mock tests and homework are still unlimited. Keep the momentum going.`;

  // Stats ---------------------------------------------------------------
  $("#statStreak").textContent = stats.streak;
  $("#statAvg").textContent = stats.avg_score ? Number(stats.avg_score).toFixed(1) : "0";
  $("#statQuestions").textContent = stats.questions_asked;
  $("#statSessions").textContent = stats.sessions_left >= 9999 ? "∞" : stats.sessions_left;
  $("#sessionsLimit").textContent = stats.sessions_left >= 9999 ? "unlimited" : `/ ${stats.sessions_limit}`;
  $("#planPill").textContent = user.plan;
  $("#streakTrend").textContent = stats.streak >= 7
    ? "Personal best — keep it alive today"
    : "Study today to grow your streak";
  $("#avgTrend").textContent = `Across ${user.exams_taken} mock ${UI.plural(user.exams_taken, "test")}`;
  $("#questionsTrend").textContent = "Asked to your AI tutor";

  if (stats.sessions_left <= 0) {
    $("#sessionsTrend").textContent = "Used up — mock tests remain free";
    $("#sessionsTrend").style.color = "var(--orange)";
  } else {
    $("#sessionsTrend").textContent = `On your ${user.plan.toLowerCase()} plan`;
  }

  // Weekly chart --------------------------------------------------------
  const chart = $("#weeklyChart");
  const counts = weekly.map((day) => day.count || 0);
  const max = Math.max(...counts, 1);
  chart.innerHTML = weekly
    .map((day) => {
      const height = Math.max(5, Math.round((day.count / max) * 100));
      return `<div class="chart-bar ${day.today ? "today" : ""}" title="${UI.escapeHtml(day.label)}: ${day.count} ${UI.plural(day.count, "activity", "activities")}">
        <div class="chart-bar-track"><div class="chart-bar-fill" style="height:${height}%"></div></div>
        <span class="chart-bar-label">${UI.escapeHtml(day.short)}</span>
      </div>`;
    })
    .join("");

  const total = counts.reduce((sum, value) => sum + value, 0);
  const bestIndex = counts.indexOf(Math.max(...counts));
  const biggestDay = max > 0 ? weekly[bestIndex].label : "—";
  $("#weekTotal").textContent = total;
  $("#weekBest").textContent = biggestDay;
  $("#weekAverage").textContent = (total / 7).toFixed(1).replace(/\.0$/, "");

  // Tasks ---------------------------------------------------------------
  $("#todayDate").textContent = longDate(serverToday);

  function renderTasks() {
    if (!tasks.length) {
      taskList.innerHTML = `<div class="empty"><strong>Nothing planned yet</strong>Add the first task for today and build a small win.</div>`;
    } else {
      taskList.innerHTML = tasks
        .map(
          (task) => `<div class="task-row ${task.completed ? "done" : ""}" data-id="${UI.escapeHtml(task.id)}">
            <button class="task-check" type="button" aria-label="${task.completed ? "Mark as not done" : "Mark as done"}">✓</button>
            <span class="task-text">${UI.escapeHtml(task.title)}</span>
            <button class="task-delete" type="button" aria-label="Delete task" title="Delete">×</button>
          </div>`
        )
        .join("");
    }
    const done = tasks.filter((task) => task.completed).length;
    taskProgress.textContent = `${done} / ${tasks.length}`;
    taskProgress.className = `pill ${tasks.length && done === tasks.length ? "green" : ""}`;
  }

  renderTasks();

  taskList.addEventListener("click", async (event) => {
    const row = event.target.closest(".task-row");
    if (!row) return;
    const task = tasks.find((item) => item.id === row.dataset.id);
    if (!task) return;

    if (event.target.closest(".task-check")) {
      if (row.dataset.busy === "1") return;
      row.dataset.busy = "1";
      const next = !task.completed;
      task.completed = next;
      row.classList.toggle("done", next);
      renderTasks();
      try {
        await API.updateTask(task.id, { completed: next });
        if (next) UI.toast("Task completed. Nice work!", "success", 2200);
      } catch (error) {
        task.completed = !next;
        renderTasks();
        UI.toast(error.message, "error");
      }
      delete row.dataset.busy;
      return;
    }

    if (event.target.closest(".task-delete")) {
      if (row.dataset.busy === "1") return;
      row.dataset.busy = "1";
      row.style.opacity = "0.45";
      try {
        await API.deleteTask(task.id);
        tasks.splice(tasks.indexOf(task), 1);
        renderTasks();
      } catch (error) {
        row.style.opacity = "";
        delete row.dataset.busy;
        UI.toast(error.message, "error");
      }
    }
  });

  taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (!title) {
      taskInput.focus();
      return;
    }
    UI.setBusy(taskAddBtn, true, "Adding…");
    try {
      const response = await API.createTask({ title, due_date: serverToday });
      tasks.push(response.task);
      taskInput.value = "";
      renderTasks();
      UI.toast("Task added to today’s plan.", "success", 2200);
    } catch (error) {
      UI.toast(error.message, "error");
    } finally {
      UI.setBusy(taskAddBtn, false);
      taskInput.focus();
    }
  });

  // Recent chats --------------------------------------------------------
  const recent = $("#recentChats");
  if (!chats.length) {
    recent.innerHTML = `<div class="empty"><strong>No conversations yet</strong>Ask your first question and it will appear here.</div>`;
  } else {
    recent.innerHTML = chats
      .map(
        (chat) => `<a class="mini-item" href="tutor.html?chat=${encodeURIComponent(chat.id)}">
          <span class="mini-icon">✦</span>
          <span class="mini-text">
            <strong>${UI.escapeHtml(chat.title || "Untitled chat")}</strong>
            <small>${UI.escapeHtml(chat.preview || "Open the conversation")}</small>
          </span>
          <span class="mini-arrow">›</span>
        </a>`
      )
      .join("");
  }

  // Learning ------------------------------------------------------------
  const next = learning.modules.find((module) => !module.completed);
  $("#learningProgress").style.width = `${learning.percent}%`;
  $("#learningFraction").textContent = `${learning.completed} of ${learning.total} modules complete`;

  if (next) {
    $("#nextModuleTitle").textContent = next.title;
    $("#nextModuleMeta").textContent = `${next.hours}h · ${next.level}`;
    $("#nextModuleDesc").textContent = next.description;
    $("#continueLearning").textContent = "Continue";
    $("#continueLearning").href = `learning.html#module-${next.id}`;
  } else {
    $("#nextModuleTitle").textContent = "Learning path complete";
    $("#nextModuleMeta").textContent = `${learning.total}/${learning.total}`;
    $("#nextModuleDesc").textContent = "You’ve completed every module. Revisit any topic whenever you need a refresher.";
    $("#continueLearning").textContent = "Review modules";
    $("#continueLearning").href = "learning.html";
  }

  document.title = `Dashboard — ${user.name} · EduAI Pakistan`;
})();
