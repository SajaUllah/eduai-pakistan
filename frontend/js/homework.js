/* ==========================================================================
   EduAI Pakistan - homework assistant
   ========================================================================== */

(async () => {
  const user = await Shell.ready;
  if (!user) return;

  const $ = UI.$;
  const form = $("#homeworkForm");
  const subjectSelect = $("#subject");
  const questionInput = $("#question");
  const questionCount = $("#questionCount");
  const solveBtn = $("#solveBtn");
  const clearBtn = $("#clearBtn");
  const imageInput = $("#imageInput");
  const uploadBox = $("#uploadBox");
  const uploadPreview = $("#uploadPreview");
  const previewImage = $("#previewImage");
  const previewName = $("#previewName");
  const previewSize = $("#previewSize");
  const removeImage = $("#removeImage");
  const recentList = $("#recentList");
  const historyCount = $("#historyCount");
  const solutionBody = $("#solutionBody");
  const solutionSub = $("#solutionSub");
  const solutionBadge = $("#solutionBadge");

  const state = {
    image: "",
    imageName: "",
    history: [],
    solving: false,
  };

  document.title = "Homework Assistant — EduAI Pakistan";

  /* ------------------------------------------------------------------- image */

  function bytesLabel(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function clearImage() {
    state.image = "";
    state.imageName = "";
    imageInput.value = "";
    uploadPreview.classList.remove("show");
    uploadBox.style.display = "";
    previewImage.removeAttribute("src");
    previewName.textContent = "Question image";
    previewSize.textContent = "";
  }

  function readImage(file) {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      UI.toast("Please choose a PNG, JPG, WEBP or GIF image.", "error");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      UI.toast("That image is larger than 4 MB. Please choose a smaller photo.", "error", 5000);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      state.image = String(reader.result || "");
      state.imageName = file.name;
      previewImage.src = state.image;
      previewName.textContent = file.name;
      previewSize.textContent = `${bytesLabel(file.size)} · ready to upload`;
      uploadPreview.classList.add("show");
      uploadBox.style.display = "none";
    };
    reader.onerror = () => UI.toast("Could not read that image. Try another file.", "error");
    reader.readAsDataURL(file);
  }

  imageInput.addEventListener("change", () => readImage(imageInput.files && imageInput.files[0]));
  removeImage.addEventListener("click", clearImage);

  ["dragenter", "dragover"].forEach((name) => {
    uploadBox.addEventListener(name, (event) => {
      event.preventDefault();
      uploadBox.classList.add("dragover");
    });
  });
  ["dragleave", "drop"].forEach((name) => {
    uploadBox.addEventListener(name, (event) => {
      event.preventDefault();
      uploadBox.classList.remove("dragover");
    });
  });
  uploadBox.addEventListener("drop", (event) => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    readImage(file);
  });

  /* ----------------------------------------------------------------- solution */

  function formatProvider(provider) {
    if (provider === "openai" || provider === "gemini") return "Live AI";
    return "Local tutor";
  }

  function renderSolution(homework, { saved = false } = {}) {
    const solution = homework.solution || {};
    const steps = Array.isArray(solution.steps) ? solution.steps : [];
    const created = homework.created_at ? UI.formatDate(homework.created_at, { time: true }) : "";

    solutionSub.textContent = `${homework.subject || "General"}${created ? ` · ${created}` : ""}`;
    solutionBadge.textContent = formatProvider(solution.provider);
    solutionBadge.className = `pill ${solution.provider === "local" || !solution.provider ? "purple" : "green"}`;

    const stepMarkup = steps
      .map(
        (step, index) => `<div class="step">
          <span class="step-num">${index + 1}</span>
          <div class="step-content">
            <strong>${UI.escapeHtml(step.title || `Step ${index + 1}`)}</strong>
            <p>${UI.escapeHtml(step.text || "").replace(/\n/g, "<br>")}</p>
          </div>
        </div>`
      )
      .join("");

    const imageMarkup = homework.image
      ? `<div class="hw-solution-image">
          <img src="${UI.escapeHtml(homework.image)}" alt="Uploaded homework question">
          <a class="btn btn-outline btn-sm" href="${UI.escapeHtml(homework.image)}" target="_blank" rel="noopener">Open image</a>
        </div>`
      : "";

    solutionBody.innerHTML = `
      <div class="hw-question">
        <small>Question</small>
        <p>${UI.escapeHtml(homework.question || "Uploaded homework question")}</p>
      </div>
      ${imageMarkup}
      <div class="step-list">
        ${stepMarkup || `<p class="muted">No working was returned. Try rephrasing the question.</p>`}
      </div>
      <div class="answer-box">
        <small>Final answer</small>
        <strong>${UI.escapeHtml(solution.answer || "See the steps above.")}</strong>
      </div>
      ${solution.explanation ? `<p class="solution-note">${UI.escapeHtml(solution.explanation)}</p>` : ""}
      <div class="hw-solution-meta">
        <span class="pill">${UI.escapeHtml(homework.subject || "General")}</span>
        ${created ? `<span>${UI.escapeHtml(created)}</span>` : ""}
        <span>·</span>
        <span>${saved ? "Saved to your history" : "Solved just now"}</span>
      </div>`;
  }

  function renderPlaceholder() {
    solutionBody.innerHTML = `<div class="solution-placeholder">
      <div class="upload-icon">✎</div>
      <h3>Ready when you are</h3>
      <p>Submit a question to see the method, the final answer and an exam tip.</p>
    </div>`;
    solutionSub.textContent = "Your answer will appear here";
    solutionBadge.textContent = "EduAI";
    solutionBadge.className = "pill purple";
  }

  /* ------------------------------------------------------------------ history */

  function renderHistory() {
    historyCount.textContent = state.history.length;
    if (!state.history.length) {
      recentList.innerHTML = `<div class="panel-empty" style="grid-column:1/-1;"><strong>No solved questions yet</strong>Your first solution will be saved here automatically.</div>`;
      return;
    }

    recentList.innerHTML = state.history
      .map(
        (item) => `<button class="recent-item" type="button" data-id="${UI.escapeHtml(item.id)}">
          <strong>${UI.escapeHtml(item.subject || "General")}</strong>
          <small>${UI.escapeHtml(UI.timeAgo(item.created_at))}</small>
          <p>${UI.escapeHtml(item.question || "Uploaded question")}</p>
        </button>`
      )
      .join("");
  }

  async function openSaved(id) {
    try {
      const response = await API.homeworkItem(id);
      renderSolution(response.homework, { saved: true });
      if (window.innerWidth < 960) {
        $("#solutionPanel").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (error) {
      UI.toast(error.message || "Could not open that solution.", "error");
    }
  }

  recentList.addEventListener("click", (event) => {
    const item = event.target.closest("[data-id]");
    if (item) openSaved(item.dataset.id);
  });

  /* -------------------------------------------------------------------- form */

  function paintCount() {
    questionCount.textContent = `${questionInput.value.length} / 3000`;
  }

  questionInput.addEventListener("input", paintCount);
  paintCount();

  function clearForm() {
    questionInput.value = "";
    subjectSelect.selectedIndex = 0;
    clearImage();
    paintCount();
    questionInput.focus();
  }

  clearBtn.addEventListener("click", clearForm);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.solving) return;

    const question = questionInput.value.trim();
    if (!question && !state.image) {
      UI.toast("Type a question or upload a photo first.", "info");
      questionInput.focus();
      return;
    }

    state.solving = true;
    UI.setBusy(solveBtn, true, "Solving…");

    try {
      const payload = {
        subject: subjectSelect.value,
        question,
      };
      if (state.image) payload.image = state.image;

      const response = await API.solveHomework(payload);
      const homework = response.homework;
      renderSolution(homework);

      state.history = [homework, ...state.history.filter((item) => item.id !== homework.id)].slice(0, 25);
      renderHistory();
      UI.toast("Solution ready. Scroll through each step.", "success", 2600);
      Shell.refreshUser();

      if (window.innerWidth < 960) {
        $("#solutionPanel").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (error) {
      UI.toast(error.message || "Could not solve that question. Please try again.", "error", 6000);
    } finally {
      state.solving = false;
      UI.setBusy(solveBtn, false);
    }
  });

  /* -------------------------------------------------------------------- boot */

  try {
    const response = await API.homework();
    state.history = response.homework || [];
    renderHistory();
  } catch (error) {
    recentList.innerHTML = `<div class="panel-empty" style="grid-column:1/-1;"><strong>Could not load history</strong>Check the server and refresh the page.</div>`;
    UI.toast(error.message || "Could not load your homework history.", "error", 5000);
  }
})();
