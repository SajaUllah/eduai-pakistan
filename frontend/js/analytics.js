/* ==========================================================================
   EduAI Pakistan - analytics
   ========================================================================== */

(async () => {
  const user = await Shell.ready;
  if (!user) return;

  const $ = UI.$;
  const chart = $("#weeklyChart");
  const subjectList = $("#subjectList");
  const subjectCount = $("#subjectCount");
  const activityList = $("#activityList");
  const activityCount = $("#activityCount");
  const insightTitle = $("#insightTitle");
  const insightText = $("#insightText");
  const insightAction = $("#insightAction");

  document.title = "Analytics — EduAI Pakistan";

  const activitySymbols = {
    chat: "✦",
    exam: "✓",
    homework: "✎",
    task: "✓",
    learning: "▤",
    account: "•",
  };

  function paintMetrics(stats) {
    const average = Number(stats.avg_score || 0);
    $("#metricAverage").textContent = average ? `${average.toFixed(1)}%` : "—";
    $("#metricAverageNote").textContent = stats.exams_taken
      ? `${stats.exams_taken} ${UI.plural(stats.exams_taken, "test")} completed`
      : "No mock tests yet";
    $("#metricStreak").textContent = `${stats.streak || 0} ${UI.plural(stats.streak, "day")}`;
    $("#metricStreakNote").textContent = stats.streak
      ? "Keep the streak alive today"
      : "Study today to start a streak";
    $("#metricQuestions").textContent = stats.questions_asked || 0;
    $("#metricMinutes").textContent = UI.formatMinutes(stats.study_minutes || 0);
    $("#metricMinutesNote").textContent = `${stats.study_sessions || 0} study ${UI.plural(
      stats.study_sessions,
      "session"
    )} recorded`;
  }

  function paintChart(weekly) {
    const counts = weekly.map((day) => Number(day.count || 0));
    const max = Math.max(...counts, 1);

    chart.innerHTML = weekly
      .map((day) => {
        const height = Math.max(5, Math.round((Number(day.count || 0) / max) * 100));
        return `<div class="chart-bar ${day.today ? "today" : ""}" title="${UI.escapeHtml(day.label)}: ${day.count} ${UI.plural(
          day.count,
          "activity",
          "activities"
        )}">
          <div class="chart-bar-track"><div class="chart-bar-fill" style="height:${height}%"></div></div>
          <span class="chart-bar-label">${UI.escapeHtml(day.short)}</span>
        </div>`;
      })
      .join("");

    const total = counts.reduce((sum, value) => sum + value, 0);
    const bestIndex = counts.indexOf(Math.max(...counts));
    const best = max > 0 ? weekly[bestIndex].label : "—";
    $("#weekTotal").textContent = total;
    $("#weekBest").textContent = best;
    $("#weekAverage").textContent = (total / 7).toFixed(1).replace(/\.0$/, "");
  }

  function paintSubjects(subjects) {
    subjectCount.textContent = `${subjects.length} ${UI.plural(subjects.length, "subject")}`;
    if (!subjects.length) {
      subjectList.innerHTML = `<div class="panel-empty"><strong>No subject data yet</strong>Take a mock test and your scores will be broken down here. <a class="auth-link" href="exam.html">Start one now</a>.</div>`;
      return;
    }

    subjectList.innerHTML = subjects
      .map((subject) => {
        const average = Math.round(Number(subject.average || 0));
        const color = average >= 75 ? "var(--green)" : average >= 50 ? "var(--blue)" : "var(--orange)";
        return `<div class="subject-row">
          <div class="row-between">
            <strong>${UI.escapeHtml(subject.subject)}</strong>
            <small>${average}% · ${subject.attempts} ${UI.plural(subject.attempts, "attempt")}</small>
          </div>
          <div class="progress"><div class="progress-fill" style="width:${average}%; background:${color};"></div></div>
        </div>`;
      })
      .join("");
  }

  function paintActivity(activities) {
    activityCount.textContent = activities.length;
    if (!activities.length) {
      activityList.innerHTML = `<div class="panel-empty"><strong>No activity yet</strong>Ask a question, solve homework or take a test to begin building your study history.</div>`;
      return;
    }

    activityList.innerHTML = activities
      .map((activity) => {
        const type = activity.type || "chat";
        return `<div class="activity-item">
          <span class="activity-icon ${UI.escapeHtml(type)}">${activitySymbols[type] || "•"}</span>
          <div class="activity-text">
            <strong>${UI.escapeHtml(activity.title || "Study activity")}</strong>
            <small>${UI.escapeHtml(UI.timeAgo(activity.created_at))}</small>
            ${activity.detail ? `<p>${UI.escapeHtml(activity.detail)}</p>` : ""}
          </div>
        </div>`;
      })
      .join("");
  }

  function paintInsight(stats, subjects, weekly) {
    if (!subjects.length) {
      insightTitle.textContent = "Start with a baseline";
      insightText.textContent =
        "You have not completed a mock test yet. One five-question test gives you a subject breakdown and a score to improve from.";
      insightAction.textContent = "Take your first mock test";
      insightAction.href = "exam.html";
      return;
    }

    const weakest = subjects[subjects.length - 1];
    const strongest = subjects[0];
    const activeDays = weekly.filter((day) => day.count > 0).length;

    if (weakest.average < 65) {
      insightTitle.textContent = `${weakest.subject} needs attention`;
      insightText.textContent = `Your average in ${weakest.subject} is ${Math.round(
        weakest.average
      )}%. Revise the related learning module, then retake a short test while the method is fresh.`;
      insightAction.textContent = "Practise with a mock test";
      insightAction.href = "exam.html";
      return;
    }

    if (activeDays < 4) {
      insightTitle.textContent = "Build a steadier week";
      insightText.textContent = `You were active on ${activeDays} of the last 7 days. Short, regular sessions protect your streak better than one long cram session.`;
      insightAction.textContent = "Open a learning module";
      insightAction.href = "learning.html";
      return;
    }

    if (stats.questions_asked < 20) {
      insightTitle.textContent = "Ask more questions";
      insightText.textContent =
        "Your scores are healthy, but asking the tutor to explain mistakes is the fastest way to close the last few gaps.";
      insightAction.textContent = "Open the AI tutor";
      insightAction.href = "tutor.html";
      return;
    }

    insightTitle.textContent = `Protect your ${strongest.subject} edge`;
    insightText.textContent = `You average ${Math.round(
      strongest.average
    )}% in ${strongest.subject}. Keep it warm with one timed review a week, then spend extra time on your next weakest topic.`;
    insightAction.textContent = "Take another mock test";
    insightAction.href = "exam.html";
  }

  try {
    const data = await API.analytics();
    paintMetrics(data.stats);
    paintChart(data.weekly || []);
    paintSubjects(data.subjects || []);
    paintActivity(data.activity || []);
    paintInsight(data.stats, data.subjects || [], data.weekly || []);

    const learning = data.learning || { completed: 0, total: 0, percent: 0 };
    $("#learningPercent").textContent = `${learning.percent}%`;
    $("#learningFraction").textContent = `${learning.completed} of ${learning.total}`;
    $("#learningProgress").style.width = `${learning.percent}%`;
  } catch (error) {
    UI.toast(error.message || "Could not load your analytics.", "error", 6000);
    subjectList.innerHTML = `<div class="panel-empty"><strong>Could not load subject performance</strong>Refresh the page to try again.</div>`;
    activityList.innerHTML = `<div class="panel-empty"><strong>Could not load activity</strong>Refresh the page to try again.</div>`;
  }
})();
