/* ==========================================================================
   EduAI Pakistan - AI tutor chat
   ========================================================================== */

(async () => {
  const user = await Shell.ready;
  if (!user) return;

  const $ = UI.$;
  const messagesEl = $("#messages");
  const chatListEl = $("#chatList");
  const chatListPanel = $("#chatListPanel");
  const chatSearch = $("#chatSearch");
  const chatCount = $("#chatCount");
  const chatPlanNote = $("#chatPlanNote");
  const chatTitle = $("#chatTitle");
  const chatMeta = $("#chatMeta");
  const languageToggle = $("#languageToggle");
  const newChatBtn = $("#newChatBtn");
  const deleteChatBtn = $("#deleteChatBtn");
  const chatListToggle = $("#chatListToggle");
  const composer = $("#composer");
  const messageInput = $("#messageInput");
  const sendBtn = $("#sendBtn");
  const quickChips = $("#quickChips");

  const state = {
    chats: [],
    active: null,
    messages: [],
    language: "English",
    search: "",
    sending: false,
    creating: false,
    createPromise: null,
    loadToken: 0,
  };

  document.title = "AI Tutor — EduAI Pakistan";

  /* ------------------------------------------------------------------ list */

  function previewOf(text) {
    return String(text || "")
      .replace(/[#*`>_]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 110);
  }

  function sortChats() {
    state.chats.sort((a, b) => {
      const left = UI.parseDate(b.updated_at)?.getTime() || 0;
      const right = UI.parseDate(a.updated_at)?.getTime() || 0;
      return left - right;
    });
  }

  function renderChatList() {
    const term = state.search.trim().toLowerCase();
    const chats = state.chats.filter((chat) => {
      if (!term) return true;
      return `${chat.title || ""} ${chat.preview || ""}`.toLowerCase().includes(term);
    });

    chatCount.textContent = state.chats.length
      ? `${state.chats.length} saved ${UI.plural(state.chats.length, "conversation")}`
      : "No conversations yet";

    if (!chats.length) {
      chatListEl.innerHTML = state.chats.length
        ? `<div class="panel-empty"><strong>No matches</strong>Try a different search.</div>`
        : `<div class="panel-empty"><strong>Your first chat starts here</strong>Tap <b>New chat</b> and ask anything from your syllabus.</div>`;
      return;
    }

    chatListEl.innerHTML = chats
      .map(
        (chat) => `<div class="chat-item ${state.active && state.active.id === chat.id ? "active" : ""}"
             data-id="${UI.escapeHtml(chat.id)}" role="button" tabindex="0"
             aria-label="Open ${UI.escapeHtml(chat.title || "conversation")}">
          <div class="chat-item-title">${UI.escapeHtml(chat.title || "New chat")}</div>
          <div class="chat-item-preview">${UI.escapeHtml(chat.preview || "No messages yet")}</div>
          <button class="chat-item-delete" type="button" data-delete="${UI.escapeHtml(chat.id)}"
                  aria-label="Delete ${UI.escapeHtml(chat.title || "chat")}" title="Delete chat">×</button>
        </div>`
      )
      .join("");
  }

  function refreshPlanNote() {
    const current = Shell.user || window.currentUser;
    if (!current || !chatPlanNote) return;
    if (current.sessions_left >= 9999) {
      chatPlanNote.textContent = "Unlimited tutor chats with your plan.";
    } else if (current.sessions_left <= 0) {
      chatPlanNote.textContent = "You have used all free tutor chats. Mock tests and homework stay unlimited.";
    } else {
      chatPlanNote.textContent = `${current.sessions_left} of ${current.sessions_limit} free tutor ${UI.plural(
        current.sessions_left,
        "chat"
      )} left. Mock tests and homework stay unlimited.`;
    }
  }

  /* ----------------------------------------------------------------- header */

  function paintLanguage() {
    languageToggle.querySelectorAll("[data-language]").forEach((button) => {
      button.classList.toggle("active", button.dataset.language === state.language);
    });
  }

  function paintHeader() {
    if (state.active) {
      chatTitle.textContent = state.active.title || "New chat";
      const count = state.messages.length;
      chatMeta.textContent = count
        ? `${count} ${UI.plural(count, "message")} · ${state.language === "Urdu" ? "اردو answers" : "English answers"}`
        : "New conversation · ready to help";
      deleteChatBtn.disabled = false;
      deleteChatBtn.style.opacity = "1";
    } else {
      chatTitle.textContent = "New conversation";
      chatMeta.textContent = "Ask anything from your syllabus";
      deleteChatBtn.disabled = true;
      deleteChatBtn.style.opacity = "0.35";
    }
    paintLanguage();
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    if (state.active) url.searchParams.set("chat", state.active.id);
    else url.searchParams.delete("chat");
    window.history.replaceState({}, "", url.pathname + url.search);
  }

  /* --------------------------------------------------------------- messages */

  function emptyMarkup() {
    return `<div class="chat-empty">
      <div class="chat-empty-icon">✦</div>
      <h2>What are we studying today?</h2>
      <p>Ask for an explanation, a worked example, or exam-focused revision help. You can switch between English and Urdu at any time.</p>
      <div class="suggestions">
        <button class="suggestion" type="button" data-send="Explain Binary Search Tree with an example">Explain a concept<span>Binary Search Tree · DSA</span></button>
        <button class="suggestion" type="button" data-send="Solve x² - 5x + 6 = 0 step by step">Solve a problem<span>Quadratic equation · Maths</span></button>
        <button class="suggestion" type="button" data-send="What is Round Robin scheduling? Give a short example.">Exam revision<span>CPU scheduling · OS</span></button>
        <button class="suggestion" type="button" data-send="Give me a realistic study plan for my final exams.">Build a study plan<span>Revision strategy</span></button>
      </div>
    </div>`;
  }

  function messageMarkup(message) {
    const isUser = message.role === "user";
    const time = UI.parseDate(message.created_at)?.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }) || "";
    const content = isUser
      ? UI.escapeHtml(message.content).replace(/\n/g, "<br>")
      : UI.renderMarkdown(message.content);
    const copy = isUser
      ? ""
      : `<button class="copy-btn" type="button" data-copy="${UI.escapeHtml(message.id)}">Copy</button>`;
    const provider = !isUser && message.provider && message.provider !== "local"
      ? `<span>· ${UI.escapeHtml(message.provider === "openai" ? "Live AI" : "Live AI")}</span>`
      : "";

    return `<div class="msg ${isUser ? "user" : "assistant"}">
      <div class="msg-avatar">${isUser ? UI.escapeHtml(user.initials || "You") : "✦"}</div>
      <div class="msg-content">
        <div class="bubble">${content}</div>
        <div class="msg-meta"><span>${isUser ? "You" : "EduAI Tutor"} · ${time}</span>${provider}${copy}</div>
      </div>
    </div>`;
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderMessages({ scroll = true } = {}) {
    if (!state.messages.length) {
      messagesEl.innerHTML = emptyMarkup();
      paintHeader();
      return;
    }
    messagesEl.innerHTML = state.messages.map(messageMarkup).join("");
    paintHeader();
    if (scroll) requestAnimationFrame(scrollToBottom);
  }

  function appendTyping() {
    const node = document.createElement("div");
    node.className = "msg assistant";
    node.id = "typingMessage";
    node.innerHTML = `<div class="msg-avatar">✦</div>
      <div class="msg-content">
        <div class="bubble"><span class="typing"><span></span><span></span><span></span></span></div>
        <div class="msg-meta"><span>EduAI is thinking…</span></div>
      </div>`;
    messagesEl.appendChild(node);
    scrollToBottom();
  }

  function removeTyping() {
    const node = $("#typingMessage");
    if (node) node.remove();
  }

  /* -------------------------------------------------------------- chat state */

  async function openChat(id, { updateUrl = true } = {}) {
    if (!id) return;
    const token = ++state.loadToken;
    chatListPanel.classList.remove("mobile-open");
    messagesEl.innerHTML = `<div class="chat-empty"><div class="chat-empty-icon">✦</div><h2>Opening conversation…</h2><p>Getting your messages ready.</p></div>`;

    try {
      const response = await API.chat(id);
      if (token !== state.loadToken) return;
      state.active = response.chat;
      state.messages = response.messages || [];
      state.language = response.chat.language === "Urdu" ? "Urdu" : "English";
      if (updateUrl) syncUrl();
      renderChatList();
      renderMessages();
      messagesEl.scrollTop = messagesEl.scrollHeight;
    } catch (error) {
      if (token !== state.loadToken) return;
      UI.toast(error.message || "Could not open that conversation.", "error");
      if (error.status === 404) {
        state.chats = state.chats.filter((chat) => chat.id !== id);
        state.active = null;
        state.messages = [];
        renderChatList();
        renderMessages();
        syncUrl();
      }
    }
  }

  function updateSummary(chat, extra = {}) {
    const index = state.chats.findIndex((item) => item.id === chat.id);
    if (index >= 0) {
      state.chats[index] = { ...state.chats[index], ...chat, ...extra };
    } else {
      state.chats.unshift({ ...chat, preview: "", message_count: 0, ...extra });
    }
    sortChats();
    renderChatList();
  }

  async function showPlanLimit() {
    const go = await UI.modal({
      title: "Your free tutor chats are used up",
      message:
        "You have used all 10 free tutor chats on your plan. Mock tests and homework are still unlimited, and every existing conversation is still available.",
      confirmLabel: "Take a mock test",
      cancelLabel: "Not now",
    });
    if (go) window.location.href = "/exam";
  }

  async function createChat() {
    // If a chat is already being created, let the caller wait for that same
    // request. This keeps a quick "New chat → send" from dropping the message.
    if (state.createPromise) return state.createPromise;
    state.creating = true;
    UI.setBusy(newChatBtn, true, "Creating…");

    state.createPromise = (async () => {
      try {
        const response = await API.createChat({ language: state.language });
        state.active = response.chat;
        state.messages = [];
        state.language = response.chat.language === "Urdu" ? "Urdu" : "English";
        updateSummary(response.chat, { preview: "", message_count: 0 });
        syncUrl();
        renderMessages();
        paintHeader();
        await Shell.refreshUser();
        refreshPlanNote();
        messageInput.focus();
        return response.chat;
      } catch (error) {
        if (error.status === 402) await showPlanLimit();
        else UI.toast(error.message || "Could not start a new chat.", "error");
        return null;
      } finally {
        state.creating = false;
        state.createPromise = null;
        UI.setBusy(newChatBtn, false);
      }
    })();

    return state.createPromise;
  }

  async function deleteChat(id) {
    const chat = state.chats.find((item) => item.id === id);
    if (!chat) return;
    const confirmed = await UI.modal({
      title: "Delete this conversation?",
      message: `“${chat.title || "New chat"}” and all of its messages will be removed. This cannot be undone.`,
      confirmLabel: "Delete chat",
      cancelLabel: "Keep it",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await API.deleteChat(id);
      state.chats = state.chats.filter((item) => item.id !== id);
      if (state.active && state.active.id === id) {
        state.active = null;
        state.messages = [];
        syncUrl();
        if (state.chats.length) {
          await openChat(state.chats[0].id);
        } else {
          renderChatList();
          renderMessages();
          paintHeader();
        }
      } else {
        renderChatList();
      }
      UI.toast("Conversation deleted.", "success", 2200);
    } catch (error) {
      UI.toast(error.message || "Could not delete the conversation.", "error");
    }
  }

  /* ----------------------------------------------------------------- language */

  async function setLanguage(language) {
    if (!["English", "Urdu"].includes(language)) return;
    const previous = state.language;
    state.language = language;
    paintLanguage();
    paintHeader();

    if (!state.active) return;
    if (state.active.language === language) return;

    try {
      const response = await API.updateChat(state.active.id, { language });
      state.active = response.chat;
      updateSummary(response.chat);
      UI.toast(language === "Urdu" ? "Answers will now be in Urdu." : "Answers will now be in English.", "success", 2200);
    } catch (error) {
      state.language = previous;
      paintLanguage();
      paintHeader();
      UI.toast(error.message || "Could not change the language.", "error");
    }
  }

  /* -------------------------------------------------------------------- send */

  async function sendMessage(raw) {
    const content = String(raw || "").trim();
    if (!content || state.sending) return;

    // A new chat may still be opening when the user hits send. Wait for it,
    // otherwise the message could be posted to the previous conversation.
    if (state.createPromise) {
      const chat = await state.createPromise;
      if (!chat) return;
    }

    if (!state.active) {
      const chat = await createChat();
      if (!chat) return;
    }

    state.sending = true;
    sendBtn.disabled = true;
    messageInput.value = "";
    autoResize();

    const temporary = {
      id: `temp-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    state.messages.push(temporary);
    renderMessages();
    appendTyping();

    try {
      const response = await API.sendMessage(state.active.id, {
        content,
        language: state.language,
      });
      state.messages = state.messages.filter((message) => message.id !== temporary.id);
      state.messages.push(response.user_message, response.assistant_message);
      state.active = response.chat;
      state.language = response.chat.language === "Urdu" ? "Urdu" : state.language;
      updateSummary(response.chat, {
        preview: previewOf(response.assistant_message.content),
        message_count: (state.chats.find((chat) => chat.id === response.chat.id)?.message_count || 0) + 2,
      });
      syncUrl();
      removeTyping();
      renderMessages();
      paintHeader();
      Shell.refreshUser().then(refreshPlanNote);
    } catch (error) {
      state.messages = state.messages.filter((message) => message.id !== temporary.id);
      removeTyping();
      renderMessages();
      messageInput.value = content;
      autoResize();
      messageInput.focus();
      if (error.status === 402) await showPlanLimit();
      else UI.toast(error.message || "The tutor could not reply. Check your connection and try again.", "error", 6000);
    } finally {
      state.sending = false;
      sendBtn.disabled = false;
    }
  }

  /* -------------------------------------------------------------------- bind */

  function autoResize() {
    messageInput.style.height = "auto";
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, 140)}px`;
  }

  chatListEl.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-delete]");
    if (remove) {
      event.stopPropagation();
      deleteChat(remove.dataset.delete);
      return;
    }
    const item = event.target.closest(".chat-item");
    if (item) openChat(item.dataset.id);
  });

  chatListEl.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const item = event.target.closest(".chat-item");
    if (!item) return;
    event.preventDefault();
    openChat(item.dataset.id);
  });

  chatSearch.addEventListener("input", () => {
    state.search = chatSearch.value;
    renderChatList();
  });

  newChatBtn.addEventListener("click", createChat);
  deleteChatBtn.addEventListener("click", () => {
    if (state.active) deleteChat(state.active.id);
  });

  languageToggle.addEventListener("click", (event) => {
    const button = event.target.closest("[data-language]");
    if (button) setLanguage(button.dataset.language);
  });

  chatListToggle.addEventListener("click", () => {
    chatListPanel.classList.toggle("mobile-open");
  });

  composer.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(messageInput.value);
  });

  messageInput.addEventListener("input", autoResize);
  messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (messageInput.value.trim()) sendMessage(messageInput.value);
    }
  });

  document.addEventListener("click", (event) => {
    if (!chatListPanel.classList.contains("mobile-open")) return;
    if (chatListPanel.contains(event.target) || chatListToggle.contains(event.target)) return;
    chatListPanel.classList.remove("mobile-open");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") chatListPanel.classList.remove("mobile-open");
  });

  messagesEl.addEventListener("click", async (event) => {
    const copy = event.target.closest("[data-copy]");
    if (copy) {
      const message = state.messages.find((item) => item.id === copy.dataset.copy);
      if (!message) return;
      const copied = await UI.copyText(message.content);
      UI.toast(copied ? "Answer copied." : "Could not copy the answer.", copied ? "success" : "error", 2000);
      return;
    }

    const send = event.target.closest("[data-send]");
    if (send) {
      sendMessage(send.dataset.send);
      return;
    }

    const prompt = event.target.closest("[data-prompt]");
    if (prompt) sendMessage(prompt.dataset.prompt);
  });

  quickChips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-prompt]");
    if (!chip) return;
    if (state.sending) return;
    sendMessage(chip.dataset.prompt);
  });

  window.addEventListener("hashchange", () => {
    const chatId = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("chat");
    if (chatId) openChat(chatId);
  });

  /* -------------------------------------------------------------------- boot */

  refreshPlanNote();

  try {
    const response = await API.chats();
    state.chats = response.chats || [];
    sortChats();
  } catch (error) {
    chatListEl.innerHTML = `<div class="panel-empty"><strong>Could not load chats</strong>Refresh the page to try again.</div>`;
    UI.toast(error.message || "Could not load your conversations.", "error", 5000);
    renderMessages();
    paintHeader();
    return;
  }

  renderChatList();
  paintHeader();

  const params = new URLSearchParams(window.location.search);
  const requested = params.get("chat");
  const initial = state.chats.find((chat) => chat.id === requested) || state.chats[0];
  if (initial) {
    await openChat(initial.id, { updateUrl: Boolean(requested) });
  } else {
    renderMessages();
    syncUrl();
  }

  autoResize();
  messageInput.focus();
})();
