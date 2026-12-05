/* ==========================================================================
   EduAI Pakistan - small fetch wrapper for the JSON API
   ========================================================================== */

const API = (() => {
  class ApiError extends Error {
    constructor(message, status = 0, code = "error") {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.code = code;
    }
  }

  async function mockRequest(path, options = {}) {
    if (!window.MockAPI || typeof window.MockAPI.handle !== "function") return null;
    const method = (options.method || "GET").toUpperCase();
    let body = options.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch (_) {}
    }
    // FormData (homework image) -> plain object
    if (body instanceof FormData) {
      const obj = {};
      for (const [k, v] of body.entries()) obj[k] = typeof v === "string" ? v : (v && v.name ? `[image:${v.name}]` : "[file]");
      body = obj;
    }
    const apiPath = path.charAt(0) === "/" ? path : "/" + path;
    return await window.MockAPI.handle(method, apiPath, body);
  }

  async function request(path, options = {}) {
    if (window.MockAPI && window.location.hostname.endsWith(".github.io")) {
      return await mockRequest(path, options);
    }
    const { method = "GET", body, headers = {}, signal } = options;
    const init = {
      method,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...headers },
      signal,
    };

    if (body !== undefined) {
      if (body instanceof FormData) {
        init.body = body;
      } else {
        init.headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }
    }

    let response;
    try {
      response = await fetch(path, init);
    } catch (error) {
      if (error && error.name === "AbortError") throw error;
      // No backend reachable (e.g. GitHub Pages static demo) -> local mock.
      if (window.MockAPI) return await mockRequest(path, options);
      throw new ApiError(
        "We couldn't reach the EduAI server. Make sure it is running, then try again.",
        0,
        "network"
      );
    }

    const contentType = response.headers.get("content-type") || "";
    let data = null;
    if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }
    }

    // Static hosting (GitHub Pages) returns 404/405 HTML for /api/* -> use mock.
    if (!response.ok && window.MockAPI && (!contentType.includes("application/json") || response.status === 404 || response.status === 405)) {
      try { return await mockRequest(path, options); } catch (e) { /* fall through to real error */ }
    }

    if (!response.ok) {
      throw new ApiError(
        (data && (data.error || data.message)) || `Request failed (${response.status}).`,
        response.status,
        (data && data.code) || "error"
      );
    }
    return data;
  }

  const get = (path) => request(path);
  const post = (path, body) => request(path, { method: "POST", body });
  const patch = (path, body) => request(path, { method: "PATCH", body });
  const del = (path) => request(path, { method: "DELETE" });

  return {
    ApiError,
    request,
    get,
    post,
    patch,
    delete: del,

    health: () => get("api/health"),

    session: () => get("api/auth/session"),
    me: () => get("api/auth/me"),
    login: (email, password) => post("api/auth/login", { email, password }),
    register: (payload) => post("api/auth/register", payload),
    logout: () => post("api/auth/logout"),
    updateProfile: (payload) => patch("api/auth/me", payload),
    changePassword: (payload) => post("api/auth/password", payload),

    dashboard: () => get("api/dashboard"),
    analytics: () => get("api/analytics"),

    chats: () => get("api/chats"),
    createChat: (payload = {}) => post("api/chats", payload),
    chat: (id) => get(`api/chats/${encodeURIComponent(id)}`),
    updateChat: (id, payload) => patch(`api/chats/${encodeURIComponent(id)}`, payload),
    deleteChat: (id) => del(`api/chats/${encodeURIComponent(id)}`),
    sendMessage: (id, payload) => post(`api/chats/${encodeURIComponent(id)}/messages`, payload),

    homework: () => get("api/homework"),
    solveHomework: (payload) => post("api/homework/solve", payload),
    homeworkItem: (id) => get(`api/homework/${encodeURIComponent(id)}`),

    tasks: (date) => get(`api/tasks?date=${encodeURIComponent(date)}`),
    createTask: (payload) => post("api/tasks", payload),
    updateTask: (id, payload) => patch(`api/tasks/${encodeURIComponent(id)}`, payload),
    deleteTask: (id) => del(`api/tasks/${encodeURIComponent(id)}`),

    learning: () => get("api/learning"),
    completeModule: (id, completed = true) =>
      post(`api/learning/${encodeURIComponent(id)}/complete`, { completed }),

    examSubjects: () => get("api/exam/subjects"),
    examQuestions: (subject, count = 5) =>
      get(`api/exam/questions?subject=${encodeURIComponent(subject)}&count=${count}`),
    submitExam: (payload) => post("api/exam/submit", payload),
  };
})();

window.API = API;
