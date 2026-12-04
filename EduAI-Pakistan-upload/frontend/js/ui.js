/* ==========================================================================
   EduAI Pakistan - shared UI helpers
   ========================================================================== */

const UI = (() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char]));

  function parseDate(value) {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split("-").map(Number);
      return new Date(year, month - 1, day);
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value, options = {}) {
    const date = parseDate(value);
    if (!date) return "—";
    const base = { month: "short", day: "numeric" };
    if (options.year || date.getFullYear() !== new Date().getFullYear()) base.year = "numeric";
    let text = date.toLocaleDateString("en-GB", base);
    if (options.time) {
      text += ` · ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
    }
    return text;
  }

  function timeAgo(value) {
    const date = parseDate(value);
    if (!date) return "just now";
    const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
    if (seconds < 45) return "just now";
    if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))}m ago`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
    const days = Math.round(seconds / 86400);
    if (days === 1) return "yesterday";
    if (days < 7) return `${days}d ago`;
    return formatDate(value);
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 5) return "Good night";
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    if (hour < 22) return "Good evening";
    return "Good night";
  }

  function initials(name) {
    const parts = String(name || "EduAI").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "E";
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function plural(count, singular, pluralForm) {
    return Number(count) === 1 ? singular : (pluralForm || `${singular}s`);
  }

  function formatMinutes(minutes) {
    const value = Math.max(0, Math.round(Number(minutes) || 0));
    if (value < 60) return `${value}m`;
    const hours = Math.floor(value / 60);
    const rest = value % 60;
    return rest ? `${hours}h ${rest}m` : `${hours}h`;
  }

  function formatClock(totalSeconds) {
    const value = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const minutes = Math.floor(value / 60);
    const seconds = value % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  const tones = ["blue", "purple", "green", "cyan", "orange", "pink", "red"];
  function toneFor(value) {
    let hash = 0;
    const text = String(value || "");
    for (let index = 0; index < text.length; index += 1) {
      hash = (hash * 31 + text.charCodeAt(index)) % 9973;
    }
    return tones[hash % tones.length];
  }

  function toast(message, type = "info", timeout = 3800) {
    let root = $("#toastRoot");
    if (!root) {
      root = document.createElement("div");
      root.id = "toastRoot";
      root.className = "toast-root";
      document.body.appendChild(root);
    }
    const iconMap = { success: "✓", error: "!", info: "i" };
    const node = document.createElement("div");
    node.className = `toast ${type}`;
    node.setAttribute("role", "status");
    node.innerHTML = `<span class="toast-icon">${iconMap[type] || "i"}</span><span>${escapeHtml(message)}</span>`;
    root.appendChild(node);
    const remove = () => {
      node.classList.add("leaving");
      setTimeout(() => node.remove(), 220);
    };
    const timer = setTimeout(remove, timeout);
    node.addEventListener("click", () => {
      clearTimeout(timer);
      remove();
    });
  }

  function modal({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false }) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <h3 id="modalTitle">${escapeHtml(title)}</h3>
          <p>${escapeHtml(message)}</p>
          <div class="modal-actions">
            <button class="btn btn-outline" data-modal-cancel>${escapeHtml(cancelLabel)}</button>
            <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-modal-confirm>${escapeHtml(confirmLabel)}</button>
          </div>
        </div>`;
      const close = (value) => {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        resolve(value);
      };
      const onKey = (event) => {
        if (event.key === "Escape") close(false);
      };
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) close(false);
      });
      $("[data-modal-cancel]", backdrop).addEventListener("click", () => close(false));
      $("[data-modal-confirm]", backdrop).addEventListener("click", () => close(true));
      document.addEventListener("keydown", onKey);
      document.body.appendChild(backdrop);
      $("[data-modal-confirm]", backdrop).focus();
    });
  }

  function setBusy(button, busy, label = "Please wait…") {
    if (!button) return;
    if (busy) {
      if (!button.dataset.originalHtml) button.dataset.originalHtml = button.innerHTML;
      button.disabled = true;
      button.innerHTML = `<span class="spinner"></span><span>${escapeHtml(label)}</span>`;
    } else {
      button.disabled = false;
      if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
      }
    }
  }

  async function copyText(text) {
    const value = String(text || "");
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement("textarea");
        area.value = value;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function debounce(fn, wait = 200) {
    let timer = null;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  /* ---------------------------------------------------------------- Markdown */

  function inlineFormat(text) {
    const inlineCodes = [];
    let output = text.replace(/`([^`\n]+)`/g, (_, code) => {
      inlineCodes.push(`<code>${code}</code>`);
      return `\u0000IC${inlineCodes.length - 1}\u0000`;
    });
    output = output.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    output = output.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    output = output.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    output = output.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    output = output.replace(/\u0000IC(\d+)\u0000/g, (_, index) => inlineCodes[Number(index)] || "");
    return output;
  }

  function isTableSeparator(line) {
    return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line || "");
  }

  function tableCells(line) {
    return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
  }

  function startsBlock(line) {
    return (
      !line.trim() ||
      /^(#{1,6})\s+/.test(line) ||
      /^\s*([-*+])\s+/.test(line) ||
      /^\s*\d+\.\s+/.test(line) ||
      /^\s*>/.test(line) ||
      /^\s*(---|\*\*\*|___)\s*$/.test(line) ||
      /^\u0000CODE\d+\u0000$/.test(line.trim())
    );
  }

  function renderMarkdown(source) {
    let text = String(source ?? "").replace(/\r\n?/g, "\n");
    const codeBlocks = [];
    text = text.replace(/```([\w+-]*)\n?([\s\S]*?)```/g, (_, language, code) => {
      codeBlocks.push({ language, code });
      return `\n\u0000CODE${codeBlocks.length - 1}\u0000\n`;
    });
    text = escapeHtml(text);
    const lines = text.split("\n");
    const html = [];
    let index = 0;

    while (index < lines.length) {
      const line = lines[index];
      if (!line.trim()) {
        index += 1;
        continue;
      }

      const codeMatch = line.trim().match(/^\u0000CODE(\d+)\u0000$/);
      if (codeMatch) {
        const block = codeBlocks[Number(codeMatch[1])];
        if (block) {
          html.push(
            `<pre><code>${escapeHtml(block.code.replace(/\n$/, ""))}</code></pre>`
          );
        }
        index += 1;
        continue;
      }

      if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
        html.push("<hr>");
        index += 1;
        continue;
      }

      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        const level = heading[1].length >= 3 ? "h4" : "h3";
        html.push(`<${level}>${inlineFormat(heading[2].trim())}</${level}>`);
        index += 1;
        continue;
      }

      if (/^\s*>/.test(line)) {
        const quote = [];
        while (index < lines.length && /^\s*>/.test(lines[index])) {
          quote.push(lines[index].replace(/^\s*>\s?/, ""));
          index += 1;
        }
        html.push(`<blockquote>${inlineFormat(quote.join(" "))}</blockquote>`);
        continue;
      }

      if (
        line.includes("|") &&
        index + 1 < lines.length &&
        isTableSeparator(lines[index + 1])
      ) {
        const headers = tableCells(line);
        index += 2;
        const rows = [];
        while (index < lines.length && lines[index].trim() && lines[index].includes("|")) {
          rows.push(tableCells(lines[index]));
          index += 1;
        }
        const head = headers.map((cell) => `<th>${inlineFormat(cell)}</th>`).join("");
        const body = rows
          .map((row) => `<tr>${row.map((cell) => `<td>${inlineFormat(cell)}</td>`).join("")}</tr>`)
          .join("");
        html.push(`<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`);
        continue;
      }

      const unordered = line.match(/^\s*[-*+]\s+/);
      if (unordered) {
        const items = [];
        while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
          items.push(lines[index].replace(/^\s*[-*+]\s+/, ""));
          index += 1;
        }
        html.push(`<ul>${items.map((item) => `<li>${inlineFormat(item)}</li>`).join("")}</ul>`);
        continue;
      }

      const ordered = line.match(/^\s*\d+\.\s+/);
      if (ordered) {
        const items = [];
        while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
          items.push(lines[index].replace(/^\s*\d+\.\s+/, ""));
          index += 1;
        }
        html.push(`<ol>${items.map((item) => `<li>${inlineFormat(item)}</li>`).join("")}</ol>`);
        continue;
      }

      const paragraph = [line.trim()];
      index += 1;
      while (index < lines.length && !startsBlock(lines[index])) {
        paragraph.push(lines[index].trim());
        index += 1;
      }
      html.push(`<p>${inlineFormat(paragraph.join(" "))}</p>`);
    }

    return html.join("");
  }

  return {
    $,
    $$,
    escapeHtml,
    formatDate,
    timeAgo,
    greeting,
    initials,
    plural,
    formatMinutes,
    formatClock,
    toneFor,
    toast,
    modal,
    setBusy,
    copyText,
    debounce,
    renderMarkdown,
    parseDate,
  };
})();

window.UI = UI;
