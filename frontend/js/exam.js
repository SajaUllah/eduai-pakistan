/* ==========================================================================
   EduAI Pakistan - timed mock tests
   ========================================================================== */

(async () => {
  const user = await Shell.ready;
  if (!user) return;

  const $ = UI.$;
  const intro = $("#examIntro");
  const quizView = $("#quizView");
  const resultView = $("#resultView");
  const subjectGrid = $("#subjectGrid");
  const introAverage = $("#introAverage");
  const introAttempts = $("#introAttempts");
  const introAttemptsNote = $("#introAttemptsNote");
  const examTitle = $("#examTitle");
  const examSub = $("#examSub");
  const examHeadActions = $("#examHeadActions");
  const quizTitle = $("#quizTitle");
  const quizMeta = $("#quizMeta");
  const timer = $("#timer");
  const quitBtn = $("#quitBtn");
  const questionIndex = $("#questionIndex");
  const questionText = $("#questionText");
  const options = $("#options");
  const prevBtn = $("#prevBtn");
  const nextBtn = $("#nextBtn");
  const questionDots = $("#questionDots");
  const answeredCount = $("#answeredCount");
  const quizProgress = $("#quizProgress");
  const submitBtn = $("#submitBtn");

  const state = {
    subjects: [],
    subject: "",
    questions: [],
    answers: {},
    current: 0,
    duration: 600,
    timeLeft: 600,
    startedAt: 0,
    timerId: null,
    active: false,
    submitting: false,
  };

  const defaultSub = "Five questions, ten minutes, and a full review so you learn from every mistake.";

  document.title = "Mock Tests — EduAI Pakistan";

  /* ------------------------------------------------------------------ common */

  function currentUser() {
    return Shell.user || window.currentUser || user;
  }

  function updateIntroStats(profile = currentUser()) {
    const attempts = Number(profile?.exams_taken || 0);
    const average = Number(profile?.avg_score || 0);
    introAverage.textContent = average ? `${average.toFixed(1)}%` : "—";
    introAttempts.textContent = attempts;
    introAttemptsNote.textContent = attempts
      ? `${attempts} ${UI.plural(attempts, "attempt")} completed`
      : "Unlimited practice";
  }

  function showView(name) {
    intro.classList.toggle("hidden", name !== "intro");
    quizView.classList.toggle("hidden", name !== "quiz");
    resultView.classList.toggle("hidden", name !== "result");
    examHeadActions.classList.toggle("hidden", name !== "intro");

    if (name === "intro") {
      examTitle.textContent = "Mock Tests";
      examSub.textContent = defaultSub;
      document.title = "Mock Tests — EduAI Pakistan";
    }
  }

  function clearTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  /* ------------------------------------------------------------------ subjects */

  function renderSubjects() {
    if (!state.subjects.length) {
      subjectGrid.innerHTML = `<div class="panel-empty" style="grid-column:1/-1;"><strong>No subjects available</strong>Refresh the page to try again.</div>`;
      return;
    }

    subjectGrid.innerHTML = state.subjects
      .map(
        (subject) => `<button class="panel subject-card" type="button" data-subject="${UI.escapeHtml(subject.name)}">
          <div class="subject-top">
            <span class="module-icon ${UI.toneFor(subject.name)}">${UI.escapeHtml(subject.icon || "✦")}</span>
            <span class="pill">${subject.count} ${UI.plural(subject.count, "question")}</span>
          </div>
          <h3>${UI.escapeHtml(subject.name)}</h3>
          <p>Five timed questions with a full explanation after you submit.</p>
          <div class="subject-meta">
            <strong>10 minutes</strong>
            <span>Start test →</span>
          </div>
        </button>`
      )
      .join("");
  }

  /* -------------------------------------------------------------------- timer */

  function paintTimer() {
    timer.textContent = `⏱ ${UI.formatClock(state.timeLeft)}`;
    timer.classList.toggle("warning", state.timeLeft <= 120 && state.timeLeft > 60);
    timer.classList.toggle("danger", state.timeLeft <= 60);
  }

  function tick() {
    if (!state.active) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
    state.timeLeft = Math.max(0, state.duration - elapsed);
    paintTimer();
    if (state.timeLeft <= 0) {
      clearTimer();
      submitExam(true);
    }
  }

  function startTimer() {
    clearTimer();
    tick();
    state.timerId = setInterval(tick, 1000);
  }

  /* ----------------------------------------------------------------- question */

  function answeredTotal() {
    return state.questions.reduce(
      (count, question) => count + (state.answers[question.id] !== undefined ? 1 : 0),
      0
    );
  }

  function renderQuestion() {
    const question = state.questions[state.current];
    if (!question) return;
    const total = state.questions.length;

    quizTitle.textContent = `${state.subject} Mock Test`;
    quizMeta.textContent = `Question ${state.current + 1} of ${total} · choose the best answer`;
    questionIndex.textContent = `Question ${state.current + 1} of ${total}`;
    questionText.textContent = question.question;

    options.innerHTML = question.options
      .map((option, index) => {
        const selected = state.answers[question.id] === index;
        return `<button class="option ${selected ? "selected" : ""}" type="button"
                  data-option="${index}" aria-pressed="${selected}">
          <span class="option-letter">${String.fromCharCode(65 + index)}</span>
          <span>${UI.escapeHtml(option)}</span>
        </button>`;
      })
      .join("");

    prevBtn.disabled = state.current === 0;
    nextBtn.disabled = state.current === total - 1;

    questionDots.innerHTML = state.questions
      .map(
        (item, index) => `<button class="dot-btn ${
          index === state.current ? "current" : ""
        } ${state.answers[item.id] !== undefined ? "answered" : ""}"
          type="button" data-index="${index}" aria-label="Go to question ${index + 1}">${index + 1}</button>`
      )
      .join("");

    const answered = answeredTotal();
    answeredCount.textContent = `${answered} / ${total}`;
    quizProgress.style.width = `${Math.round((answered / total) * 100)}%`;
    submitBtn.textContent = answered === total ? "Submit test" : "Submit test";
    paintTimer();

    examTitle.textContent = `${state.subject} Mock Test`;
    examSub.textContent = `Question ${state.current + 1} of ${total} · ${UI.formatClock(state.timeLeft)} remaining`;
    document.title = `${state.subject} Mock Test — EduAI Pakistan`;
  }

  function selectOption(index) {
    const question = state.questions[state.current];
    if (!question) return;
    state.answers[question.id] = index;
    renderQuestion();
  }

  function goTo(index) {
    if (index < 0 || index >= state.questions.length) return;
    state.current = index;
    renderQuestion();
    quizView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* -------------------------------------------------------------------- start */

  async function startExam(subject, button) {
    if (state.submitting) return;
    if (button) UI.setBusy(button, true, "Loading…");
    try {
      const response = await API.examQuestions(subject, 5);
      if (!response.questions || !response.questions.length) {
        UI.toast("No questions are available for that subject yet.", "error");
        return;
      }
      clearTimer();
      state.subject = response.subject || subject;
      state.questions = response.questions;
      state.answers = {};
      state.current = 0;
      state.duration = Number(response.time_limit) || 600;
      state.timeLeft = state.duration;
      state.startedAt = Date.now();
      state.active = true;
      state.submitting = false;
      showView("quiz");
      renderQuestion();
      startTimer();
      quizView.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      UI.toast(error.message || "Could not start the mock test.", "error", 6000);
    } finally {
      if (button) UI.setBusy(button, false);
    }
  }

  /* ------------------------------------------------------------------- submit */

  async function requestSubmit(auto = false) {
    if (!state.active || state.submitting) return;
    if (!auto) {
      const unanswered = state.questions.length - answeredTotal();
      const message = unanswered
        ? `${unanswered} ${UI.plural(unanswered, "question")} ${unanswered === 1 ? "is" : "are"} unanswered and will be marked wrong. Submit now?`
        : "Your answers will be marked immediately and you will see the full review.";
      const confirmed = await UI.modal({
        title: "Submit this mock test?",
        message,
        confirmLabel: "Submit test",
        cancelLabel: "Keep working",
      });
      if (!confirmed || !state.active) return;
    }
    await submitExam(auto);
  }

  async function submitExam(auto = false) {
    if (!state.active || state.submitting) return;
    state.submitting = true;
    clearTimer();
    UI.setBusy(submitBtn, true, auto ? "Time up…" : "Submitting…");

    const timeTaken = Math.min(
      state.duration,
      Math.max(1, Math.round((Date.now() - state.startedAt) / 1000))
    );

    try {
      const response = await API.submitExam({
        subject: state.subject,
        question_ids: state.questions.map((question) => question.id),
        answers: state.answers,
        time_taken: timeTaken,
      });
      state.active = false;
      state.submitting = false;
      UI.setBusy(submitBtn, false);
      renderResult(response.result);
      if (response.user) updateIntroStats(response.user);
      Shell.refreshUser().then((profile) => updateIntroStats(profile));
    } catch (error) {
      state.submitting = false;
      UI.setBusy(submitBtn, false);
      UI.toast(error.message || "Could not submit your test. Your answers are still here.", "error", 6000);
      if (state.timeLeft > 0) startTimer();
    }
  }

  /* ------------------------------------------------------------------- result */

  function resultHeading(percent) {
    if (percent >= 85) return ["Outstanding result", "You have a strong grip on this topic. Keep the streak alive."];
    if (percent >= 70) return ["A solid performance", "You are on track. Review the missed questions and try again in a few days."];
    if (percent >= 50) return ["Good foundation", "You know part of the topic. The review below shows exactly where to focus."];
    return ["A useful baseline", "Do not worry — read each explanation, then revise the topic and try again."];
  }

  function renderResult(result) {
    state.active = false;
    clearTimer();
    showView("result");
    resultView.className = "";
    const percent = Number(result.percent || 0);
    const [heading, message] = resultHeading(percent);

    const review = (result.review || [])
      .map((item, index) => {
        const correctText = item.options[item.correct] ?? "—";
        const selectedText =
          item.selected === null || item.selected === undefined
            ? "Not answered"
            : item.options[item.selected] ?? "—";
        return `<div class="review-item ${item.is_correct ? "correct" : "wrong"}">
          <div class="review-head">
            <span class="pill ${item.is_correct ? "green" : "red"}">${item.is_correct ? "✓ Correct" : "✕ Review"}</span>
            <strong>${index + 1}. ${UI.escapeHtml(item.question)}</strong>
          </div>
          <p><strong>Correct answer:</strong> ${UI.escapeHtml(correctText)}</p>
          ${item.is_correct ? "" : `<p><strong>Your answer:</strong> ${UI.escapeHtml(selectedText)}</p>`}
          <p class="review-answer">${UI.escapeHtml(item.explanation || "")}</p>
        </div>`;
      })
      .join("");

    resultView.innerHTML = `<div class="panel result-card">
      <div class="score-ring" style="--pct:${percent}">
        <div><strong>${percent}%</strong><small>${result.score} of ${result.total} correct</small></div>
      </div>
      <h2>${heading}</h2>
      <p>${message}</p>
      <div class="result-stats">
        <div class="result-stat"><strong>${result.score} / ${result.total}</strong><small>SCORE</small></div>
        <div class="result-stat"><strong>${percent}%</strong><small>PERCENTAGE</small></div>
        <div class="result-stat"><strong>${UI.formatClock(result.time_taken)}</strong><small>TIME TAKEN</small></div>
      </div>
      <div class="row" style="justify-content:center; flex-wrap:wrap;">
        <button class="btn btn-primary" type="button" data-action="restart">Take another test</button>
        <a class="btn btn-outline" href="tutor.html">Review with the tutor</a>
        <a class="btn btn-ghost" href="analytics.html">See analytics</a>
      </div>
      <div class="review-list">${review || `<div class="panel-empty"><strong>No review available</strong>Start a new test to see explanations.</div>`}</div>
    </div>`;

    examTitle.textContent = "Mock Test Result";
    examSub.textContent = `${state.subject} · ${percent}% · ${UI.formatClock(result.time_taken)} taken`;
    document.title = `Result: ${percent}% — EduAI Pakistan`;
    resultView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* -------------------------------------------------------------------- reset */

  function resetToIntro() {
    clearTimer();
    state.active = false;
    state.submitting = false;
    state.questions = [];
    state.answers = {};
    state.current = 0;
    state.timeLeft = state.duration;
    resultView.innerHTML = "";
    resultView.className = "hidden";
    showView("intro");
    updateIntroStats();
    renderSubjects();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* --------------------------------------------------------------------- bind */

  subjectGrid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-subject]");
    if (card) startExam(card.dataset.subject, card);
  });

  options.addEventListener("click", (event) => {
    const option = event.target.closest("[data-option]");
    if (option) selectOption(Number(option.dataset.option));
  });

  prevBtn.addEventListener("click", () => goTo(state.current - 1));
  nextBtn.addEventListener("click", () => goTo(state.current + 1));
  questionDots.addEventListener("click", (event) => {
    const dot = event.target.closest("[data-index]");
    if (dot) goTo(Number(dot.dataset.index));
  });

  submitBtn.addEventListener("click", () => requestSubmit(false));

  quitBtn.addEventListener("click", async () => {
    const confirmed = await UI.modal({
      title: "Leave this mock test?",
      message: "Your answers will not be marked and this attempt will not be saved.",
      confirmLabel: "Leave test",
      cancelLabel: "Keep going",
      danger: true,
    });
    if (confirmed) resetToIntro();
  });

  resultView.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action='restart']");
    if (button) resetToIntro();
  });

  document.addEventListener("keydown", (event) => {
    if (!state.active || state.submitting || document.querySelector(".modal-backdrop")) return;
    const question = state.questions[state.current];
    if (!question) return;
    if (/^[1-4]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (index < question.options.length) {
        event.preventDefault();
        selectOption(index);
      }
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(state.current - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(state.current + 1);
    }
  });

  window.addEventListener("beforeunload", (event) => {
    if (!state.active) return;
    event.preventDefault();
    event.returnValue = "";
  });

  /* --------------------------------------------------------------------- boot */

  updateIntroStats();
  try {
    const response = await API.examSubjects();
    state.subjects = response.subjects || [];
    renderSubjects();
  } catch (error) {
    subjectGrid.innerHTML = `<div class="panel-empty" style="grid-column:1/-1;"><strong>Could not load subjects</strong>Make sure the server is running, then refresh the page.</div>`;
    UI.toast(error.message || "Could not load exam subjects.", "error", 6000);
  }
})();
