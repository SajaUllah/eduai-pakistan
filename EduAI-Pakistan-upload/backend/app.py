"""EduAI Pakistan - zero-dependency Python web server and JSON API."""

from __future__ import annotations

import json
import mimetypes
import random
import re
import traceback
from datetime import date
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from ai import TutorEngine, topic_title
from auth import (
    ALLOWED_PREPARING,
    authenticate,
    change_password,
    compute_streak,
    create_session,
    destroy_session,
    public_user,
    register_user,
    session_user,
    touch_activity,
    update_user,
)
from config import (
    APP_NAME,
    APP_VERSION,
    DEBUG,
    FRONTEND_DIR,
    HOST,
    MAX_BODY_BYTES,
    MAX_UPLOAD_BYTES,
    PORT,
    SESSION_COOKIE,
    SESSION_DAYS,
    UPLOAD_DIR,
    ensure_directories,
)
from content import EXAM_BANK, LEARNING_MODULES, exam_subjects, find_exam_question
from seed import seed_demo, seed_new_user
from storage import create_store
from utils import (
    ApiError,
    clean_text,
    clamp,
    date_str,
    day_key,
    dumps,
    initials,
    json_safe,
    loads,
    new_id,
    now,
    now_iso,
    safe_filename,
)

STATE: dict = {"store": None, "ai": TutorEngine()}

STATIC_PAGES = {
    "/": "index.html",
    "/index.html": "index.html",
    "/login": "login.html",
    "/login.html": "login.html",
    "/register": "register.html",
    "/register.html": "register.html",
    "/dashboard": "dashboard.html",
    "/dashboard.html": "dashboard.html",
    "/tutor": "tutor.html",
    "/tutor.html": "tutor.html",
    "/homework": "homework.html",
    "/homework.html": "homework.html",
    "/learning": "learning.html",
    "/learning.html": "learning.html",
    "/exam": "exam.html",
    "/exam.html": "exam.html",
    "/analytics": "analytics.html",
    "/analytics.html": "analytics.html",
}


def init_app() -> None:
    ensure_directories()
    store = create_store()
    seed_demo(store)
    STATE["store"] = store
    STATE["ai"] = TutorEngine()


def _store():
    if STATE["store"] is None:
        init_app()
    return STATE["store"]


def _ai() -> TutorEngine:
    if STATE.get("ai") is None:
        STATE["ai"] = TutorEngine()
    return STATE["ai"]


def _owned(store, collection: str, doc_id: str, user_id: str) -> dict:
    doc = store.get(collection, doc_id)
    if not doc or doc.get("user_id") != user_id:
        raise ApiError("Not found.", 404, "not_found")
    return doc


def _user_or_401(store, token: str | None) -> dict:
    user = session_user(store, token)
    if not user:
        raise ApiError("Please sign in to continue.", 401, "unauthorized")
    return user


def _chat_summaries(store, user_id: str, limit: int = 20) -> list[dict]:
    chats = store.query(
        "chats",
        [("user_id", "eq", user_id)],
        order_by="updated_at",
        desc=True,
        limit=limit,
    )
    summaries = []
    for chat in chats:
        messages = store.query(
            "messages",
            [("chat_id", "eq", chat["id"])],
            order_by="created_at",
            desc=True,
            limit=1,
        )
        count = store.count("messages", [("chat_id", "eq", chat["id"])])
        preview = ""
        if messages:
            preview = re.sub(r"[#*`>_]", "", messages[0].get("content", ""))
            preview = re.sub(r"\s+", " ", preview).strip()[:110]
        summaries.append({**chat, "message_count": count, "preview": preview})
    return summaries


def _weekly_activity(store, user_id: str) -> list[dict]:
    docs = store.query(
        "activity",
        [("user_id", "eq", user_id)],
        order_by="created_at",
        desc=True,
        limit=400,
    )
    days = [date_str(-i) for i in range(6, -1, -1)]
    counts = {day: 0 for day in days}
    for doc in docs:
        key = doc.get("date") or day_key(doc.get("created_at"))
        if key in counts:
            counts[key] += 1
    labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    result = []
    for index, day in enumerate(days):
        parsed = date.fromisoformat(day)
        result.append(
            {
                "date": day,
                "label": labels[parsed.weekday()],
                "short": labels[parsed.weekday()][0],
                "count": counts[day],
                "today": index == len(days) - 1,
            }
        )
    return result


def _learning_summary(store, user_id: str) -> dict:
    progress = store.query("learning_progress", [("user_id", "eq", user_id)])
    completed_ids = {item.get("module_id") for item in progress if item.get("completed")}
    modules = []
    for module in LEARNING_MODULES:
        completed = module["id"] in completed_ids
        modules.append({**module, "completed": completed, "progress": 100 if completed else 0})
    completed_count = sum(1 for m in modules if m["completed"])
    return {
        "modules": modules,
        "completed": completed_count,
        "total": len(modules),
        "percent": round((completed_count / len(modules)) * 100) if modules else 0,
    }


def _tasks_for(store, user_id: str, due_date: str) -> list[dict]:
    tasks = store.query(
        "tasks",
        [("user_id", "eq", user_id), ("due_date", "eq", due_date)],
        order_by="created_at",
        desc=False,
    )
    tasks.sort(key=lambda item: (bool(item.get("completed")), item.get("created_at", "")))
    return tasks


def _dashboard_payload(store, user: dict) -> dict:
    user_id = user["id"]
    tasks = _tasks_for(store, user_id, date_str())
    weekly = _weekly_activity(store, user_id)
    learning = _learning_summary(store, user_id)
    chats = _chat_summaries(store, user_id, limit=4)
    return {
        "user": public_user(user),
        "stats": {
            "streak": user.get("streak", 0),
            "avg_score": public_user(user)["avg_score"],
            "questions_asked": user.get("questions_asked", 0),
            "sessions_left": public_user(user)["sessions_left"],
            "sessions_limit": public_user(user)["sessions_limit"],
            "study_sessions": user.get("study_sessions", 0),
        },
        "tasks": tasks,
        "weekly": weekly,
        "learning": learning,
        "recent_chats": chats,
    }


class EduAIHandler(BaseHTTPRequestHandler):
    server_version = "EduAI/1.0"
    protocol_version = "HTTP/1.1"

    # ------------------------------------------------------------------
    # HTTP plumbing
    # ------------------------------------------------------------------

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        if DEBUG:
            print(f"[HTTP] {self.address_string()} - {fmt % args}")

    def do_GET(self) -> None:  # noqa: N802
        self._dispatch("GET")

    def do_POST(self) -> None:  # noqa: N802
        self._dispatch("POST")

    def do_PATCH(self) -> None:  # noqa: N802
        self._dispatch("PATCH")

    def do_DELETE(self) -> None:  # noqa: N802
        self._dispatch("DELETE")

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self.send_header("Allow", "GET, POST, PATCH, DELETE, OPTIONS")
        self.end_headers()

    @property
    def store(self):
        return _store()

    def _dispatch(self, method: str) -> None:
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        self.query = parse_qs(parsed.query)
        self._method = method
        try:
            if path.startswith("/api/"):
                self._check_origin()
                self._route_api(method, path)
            else:
                self._serve_static(path)
        except ApiError as exc:
            self._send_json(
                {"error": exc.message, "code": exc.code},
                status=exc.status,
            )
        except BrokenPipeError:
            pass
        except Exception as exc:  # noqa: BLE001
            if DEBUG:
                traceback.print_exc()
            self._send_json(
                {"error": "Something went wrong on the server.", "detail": str(exc) if DEBUG else None},
                status=500,
            )

    def _check_origin(self) -> None:
        if self._method in {"GET", "HEAD", "OPTIONS"}:
            return
        origin = self.headers.get("Origin")
        if not origin:
            return
        origin_host = urlparse(origin).netloc
        host = self.headers.get("Host", "")
        if origin_host and host and origin_host != host:
            raise ApiError("Cross-origin request blocked.", 403, "forbidden")

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY_BYTES:
            raise ApiError("Request is too large.", 413, "too_large")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ApiError("Invalid JSON body.", 400, "invalid_json")
        if not isinstance(data, dict):
            raise ApiError("Expected a JSON object.", 400, "invalid_json")
        return data

    def _send_json(self, payload: dict, status: int = 200, cookie: str | None = None) -> None:
        body = json.dumps(json_safe(payload), ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, path: Path, content_type: str | None = None) -> None:
        if not path.exists() or not path.is_file():
            self._send_json({"error": "File not found."}, 404)
            return
        data = path.read_bytes()
        ctype = content_type or mimetypes.guess_type(str(path))[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        # Local project files change often while the app is being edited.
        # no-cache still lets the browser keep a copy, but it revalidates it
        # before every use so a stale JS/CSS bundle can never hide a fix.
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def _session_cookie(self, token: str) -> str:
        max_age = SESSION_DAYS * 86400
        secure = "; Secure" if self.headers.get("X-Forwarded-Proto") == "https" else ""
        return f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={max_age}{secure}"

    @staticmethod
    def _clear_cookie() -> str:
        return f"{SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT"

    def _cookie_token(self) -> str | None:
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        cookie = SimpleCookie()
        try:
            cookie.load(raw)
        except Exception:  # noqa: BLE001
            return None
        morsel = cookie.get(SESSION_COOKIE)
        return morsel.value if morsel else None

    def _me(self) -> dict:
        return _user_or_401(self.store, self._cookie_token())

    # ------------------------------------------------------------------
    # Static files
    # ------------------------------------------------------------------

    def _serve_static(self, path: str) -> None:
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return

        if path.startswith("/uploads/"):
            filename = safe_filename(Path(path).name)
            self._send_file(UPLOAD_DIR / filename)
            return

        if path in STATIC_PAGES:
            self._send_file(FRONTEND_DIR / STATIC_PAGES[path], "text/html; charset=utf-8")
            return

        if path.startswith(("/css/", "/js/", "/assets/")):
            relative = path.lstrip("/")
            candidate = (FRONTEND_DIR / relative).resolve()
            try:
                candidate.relative_to(FRONTEND_DIR.resolve())
            except ValueError:
                raise ApiError("Not found.", 404, "not_found")
            self._send_file(candidate)
            return

        # A neat fallback for direct .html requests.
        if path.endswith(".html"):
            candidate = (FRONTEND_DIR / path.lstrip("/")).resolve()
            try:
                candidate.relative_to(FRONTEND_DIR.resolve())
            except ValueError:
                raise ApiError("Not found.", 404, "not_found")
            self._send_file(candidate, "text/html; charset=utf-8")
            return

        raise ApiError("Page not found.", 404, "not_found")

    # ------------------------------------------------------------------
    # API routing
    # ------------------------------------------------------------------

    def _route_api(self, method: str, path: str) -> None:
        if path == "/api/health" and method == "GET":
            self._send_json(
                {
                    "status": "ok",
                    "app": APP_NAME,
                    "version": APP_VERSION,
                    "storage": self.store.mode,
                    "ai": _ai().status(),
                }
            )
            return

        if path == "/api/auth/register" and method == "POST":
            self._api_register()
            return
        if path == "/api/auth/login" and method == "POST":
            self._api_login()
            return
        if path == "/api/auth/logout" and method == "POST":
            destroy_session(self.store, self._cookie_token())
            self._send_json({"ok": True}, cookie=self._clear_cookie())
            return
        if path == "/api/auth/session" and method == "GET":
            # Optional endpoint for public pages: returns 200 with a null user
            # instead of a 401 when nobody is signed in.
            user = session_user(self.store, self._cookie_token())
            self._send_json({"user": public_user(user) if user else None})
            return
        if path == "/api/auth/me" and method == "GET":
            self._send_json({"user": public_user(self._me())})
            return
        if path == "/api/auth/me" and method == "PATCH":
            self._api_update_me()
            return
        if path == "/api/auth/password" and method == "POST":
            self._api_change_password()
            return

        if path == "/api/dashboard" and method == "GET":
            self._send_json(_dashboard_payload(self.store, self._me()))
            return
        if path == "/api/analytics" and method == "GET":
            self._api_analytics()
            return

        if path == "/api/chats":
            if method == "GET":
                user = self._me()
                self._send_json({"chats": _chat_summaries(self.store, user["id"])})
                return
            if method == "POST":
                self._api_chat_create()
                return
        match = re.fullmatch(r"/api/chats/([^/]+)/messages", path)
        if match and method == "POST":
            self._api_chat_message(match.group(1))
            return
        match = re.fullmatch(r"/api/chats/([^/]+)", path)
        if match:
            chat_id = match.group(1)
            if method == "GET":
                self._api_chat_get(chat_id)
                return
            if method == "PATCH":
                self._api_chat_update(chat_id)
                return
            if method == "DELETE":
                self._api_chat_delete(chat_id)
                return

        if path == "/api/homework" and method == "GET":
            self._api_homework_list()
            return
        if path == "/api/homework/solve" and method == "POST":
            self._api_homework_solve()
            return
        match = re.fullmatch(r"/api/homework/([^/]+)", path)
        if match and method == "GET":
            self._api_homework_get(match.group(1))
            return

        if path == "/api/tasks":
            if method == "GET":
                self._api_tasks_list()
                return
            if method == "POST":
                self._api_task_create()
                return
        match = re.fullmatch(r"/api/tasks/([^/]+)", path)
        if match:
            if method == "PATCH":
                self._api_task_update(match.group(1))
                return
            if method == "DELETE":
                self._api_task_delete(match.group(1))
                return

        if path == "/api/learning" and method == "GET":
            user = self._me()
            self._send_json(_learning_summary(self.store, user["id"]))
            return
        match = re.fullmatch(r"/api/learning/([^/]+)/complete", path)
        if match and method == "POST":
            self._api_learning_complete(match.group(1))
            return

        if path == "/api/exam/subjects" and method == "GET":
            self._send_json({"subjects": exam_subjects()})
            return
        if path == "/api/exam/questions" and method == "GET":
            self._api_exam_questions()
            return
        if path == "/api/exam/submit" and method == "POST":
            self._api_exam_submit()
            return

        raise ApiError("API endpoint not found.", 404, "not_found")

    # ------------------------------------------------------------------
    # Auth endpoints
    # ------------------------------------------------------------------

    def _api_register(self) -> None:
        data = self._read_json()
        user = register_user(
            self.store,
            data.get("name", ""),
            data.get("email", ""),
            data.get("password", ""),
            data.get("preparing_for", "BSCS"),
        )
        seed_new_user(self.store, user)
        token = create_session(self.store, user["id"])
        self._send_json(
            {"user": public_user(user)},
            status=201,
            cookie=self._session_cookie(token),
        )

    def _api_login(self) -> None:
        data = self._read_json()
        user = authenticate(self.store, data.get("email", ""), data.get("password", ""))
        user["last_active"] = now_iso()
        user["streak"] = compute_streak(self.store, user["id"])
        self.store.put("users", user["id"], user)
        token = create_session(self.store, user["id"])
        self._send_json({"user": public_user(user)}, cookie=self._session_cookie(token))

    def _api_update_me(self) -> None:
        user = self._me()
        data = self._read_json()
        changes = {}
        if "name" in data:
            name = clean_text(data.get("name"), 80)
            if len(name) < 2:
                raise ApiError("Please enter your full name.", 422, "invalid_name")
            changes["name"] = name
        if "preparing_for" in data:
            preparing = str(data.get("preparing_for") or "").upper()
            if preparing not in ALLOWED_PREPARING:
                raise ApiError("Choose a valid programme.", 422, "invalid_programme")
            changes["preparing_for"] = preparing
        if not changes:
            raise ApiError("Nothing to update.", 422, "no_changes")
        updated = update_user(self.store, user["id"], changes)
        self._send_json({"user": public_user(updated)})

    def _api_change_password(self) -> None:
        user = self._me()
        data = self._read_json()
        change_password(self.store, user, data.get("current_password", ""), data.get("new_password", ""))
        self._send_json({"ok": True})

    # ------------------------------------------------------------------
    # Chat endpoints
    # ------------------------------------------------------------------

    def _api_chat_create(self) -> None:
        user = self._me()
        data = self._read_json()
        prof = public_user(user)
        if prof["sessions_left"] <= 0:
            raise ApiError(
                "Your free tutor sessions are used up. Upgrade to Premium for unlimited chats.",
                402,
                "plan_limit",
            )
        chat_id = new_id("chat")
        timestamp = now_iso()
        chat = {
            "id": chat_id,
            "user_id": user["id"],
            "title": clean_text(data.get("title"), 80) or "New chat",
            "language": data.get("language", "English") if data.get("language") in {"English", "Urdu"} else "English",
            "created_at": timestamp,
            "updated_at": timestamp,
        }
        self.store.put("chats", chat_id, chat)
        user["sessions_used"] = int(user.get("sessions_used") or 0) + 1
        user["study_sessions"] = int(user.get("study_sessions") or 0) + 1
        user["last_active"] = timestamp
        user["streak"] = user.get("streak") or 0
        self.store.put("users", user["id"], user)
        self._send_json({"chat": chat}, status=201)

    def _api_chat_get(self, chat_id: str) -> None:
        user = self._me()
        chat = _owned(self.store, "chats", chat_id, user["id"])
        messages = self.store.query(
            "messages",
            [("chat_id", "eq", chat_id)],
            order_by="created_at",
            desc=False,
        )
        self._send_json({"chat": chat, "messages": messages})

    def _api_chat_update(self, chat_id: str) -> None:
        user = self._me()
        chat = _owned(self.store, "chats", chat_id, user["id"])
        data = self._read_json()
        if "title" in data:
            title = clean_text(data.get("title"), 80)
            if title:
                chat["title"] = title
        if "language" in data and data.get("language") in {"English", "Urdu"}:
            chat["language"] = data["language"]
        chat["updated_at"] = now_iso()
        self.store.put("chats", chat_id, chat)
        self._send_json({"chat": chat})

    def _api_chat_delete(self, chat_id: str) -> None:
        user = self._me()
        _owned(self.store, "chats", chat_id, user["id"])
        messages = self.store.query("messages", [("chat_id", "eq", chat_id)])
        for message in messages:
            self.store.delete("messages", message["id"])
        self.store.delete("chats", chat_id)
        self._send_json({"ok": True})

    def _api_chat_message(self, chat_id: str) -> None:
        user = self._me()
        chat = _owned(self.store, "chats", chat_id, user["id"])
        data = self._read_json()
        content = clean_text(data.get("content"), 3000)
        if not content:
            raise ApiError("Type a question first.", 422, "empty_message")
        language = chat.get("language", "English")
        if data.get("language") in {"English", "Urdu"}:
            language = data["language"]
            chat["language"] = language

        history = self.store.query(
            "messages",
            [("chat_id", "eq", chat_id)],
            order_by="created_at",
            desc=True,
            limit=14,
        )
        history.reverse()

        timestamp = now_iso()
        user_message = {
            "id": new_id("msg"),
            "chat_id": chat_id,
            "role": "user",
            "content": content,
            "created_at": timestamp,
        }
        self.store.put("messages", user_message["id"], user_message)

        result = _ai().answer(content, language, history)
        assistant_message = {
            "id": new_id("msg"),
            "chat_id": chat_id,
            "role": "assistant",
            "content": result["content"],
            "provider": result.get("provider", "local"),
            "created_at": now_iso(),
        }
        self.store.put("messages", assistant_message["id"], assistant_message)

        if chat.get("title") in {"", "New chat", "Untitled"}:
            chat["title"] = topic_title(content)
        chat["updated_at"] = now_iso()
        self.store.put("chats", chat_id, chat)

        user["questions_asked"] = int(user.get("questions_asked") or 0) + 1
        user["last_active"] = now_iso()
        self.store.put("users", user["id"], user)

        touch_activity(
            self.store,
            user["id"],
            "chat",
            f"Asked about {chat['title']}",
            content[:160],
        )
        self._send_json(
            {
                "user_message": user_message,
                "assistant_message": assistant_message,
                "chat": chat,
            },
            status=201,
        )

    # ------------------------------------------------------------------
    # Homework endpoints
    # ------------------------------------------------------------------

    def _save_image(self, data_url: str) -> str | None:
        if not data_url:
            return None
        match = re.match(r"data:image/(png|jpe?g|webp|gif);base64,(.+)", data_url, re.I | re.S)
        if not match:
            raise ApiError("Unsupported image format.", 422, "invalid_image")
        import base64

        try:
            raw = base64.b64decode(match.group(2), validate=True)
        except Exception:  # noqa: BLE001
            raise ApiError("Invalid image data.", 422, "invalid_image")
        if len(raw) > MAX_UPLOAD_BYTES:
            raise ApiError("Image is too large (max 4 MB).", 413, "image_too_large")
        extension = "jpg" if match.group(1).lower() in {"jpeg", "jpg"} else match.group(1).lower()
        filename = f"{new_id('img')}.{extension}"
        (UPLOAD_DIR / filename).write_bytes(raw)
        return f"/uploads/{filename}"

    def _api_homework_solve(self) -> None:
        user = self._me()
        data = self._read_json()
        subject = clean_text(data.get("subject"), 80) or "General"
        question = clean_text(data.get("question"), 3000)
        image = data.get("image")
        image_path = self._save_image(image) if isinstance(image, str) and image else None
        if not question and not image_path:
            raise ApiError("Type a question or upload an image.", 422, "empty_question")

        if question:
            try:
                solution = _ai().solve_homework(subject, question)
            except ValueError as exc:
                raise ApiError(str(exc), 422, "invalid_question")
        else:
            solution = {
                "steps": [
                    {"title": "Image received", "text": "Your photo has been uploaded successfully."},
                    {"title": "Add the question text", "text": "Type the question exactly as it appears in the photo so the tutor can solve it step by step."},
                    {"title": "Need help now?", "text": "For diagrams, describe what is labelled and what you are asked to find."},
                ],
                "answer": "Please type the question text to get the final answer.",
                "explanation": "Text questions always produce the most accurate step-by-step solution.",
                "provider": "local",
            }

        doc = {
            "id": new_id("hw"),
            "user_id": user["id"],
            "subject": subject,
            "question": question or "Uploaded a photo of a homework question.",
            "image": image_path,
            "solution": dumps(solution),
            "created_at": now_iso(),
        }
        self.store.put("homework", doc["id"], doc)
        user["study_sessions"] = int(user.get("study_sessions") or 0) + 1
        user["last_active"] = now_iso()
        self.store.put("users", user["id"], user)
        touch_activity(
            self.store,
            user["id"],
            "homework",
            f"Solved a {subject} question",
            question[:160],
        )
        self._send_json({"homework": {**doc, "solution": solution}}, status=201)

    def _api_homework_list(self) -> None:
        user = self._me()
        docs = self.store.query(
            "homework",
            [("user_id", "eq", user["id"])],
            order_by="created_at",
            desc=True,
            limit=25,
        )
        for doc in docs:
            doc["solution"] = loads(doc.get("solution"), {})
        self._send_json({"homework": docs})

    def _api_homework_get(self, homework_id: str) -> None:
        user = self._me()
        doc = _owned(self.store, "homework", homework_id, user["id"])
        doc["solution"] = loads(doc.get("solution"), {})
        self._send_json({"homework": doc})

    # ------------------------------------------------------------------
    # Tasks endpoints
    # ------------------------------------------------------------------

    def _api_tasks_list(self) -> None:
        user = self._me()
        due = (self.query.get("date") or [date_str()])[0]
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", due):
            due = date_str()
        self._send_json({"tasks": _tasks_for(self.store, user["id"], due), "date": due})

    def _api_task_create(self) -> None:
        user = self._me()
        data = self._read_json()
        title = clean_text(data.get("title"), 120)
        if not title:
            raise ApiError("Enter a task title.", 422, "empty_task")
        due = clean_text(data.get("due_date"), 10) or date_str()
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", due):
            due = date_str()
        task = {
            "id": new_id("task"),
            "user_id": user["id"],
            "title": title,
            "completed": False,
            "due_date": due,
            "created_at": now_iso(),
        }
        self.store.put("tasks", task["id"], task)
        self._send_json({"task": task}, status=201)

    def _api_task_update(self, task_id: str) -> None:
        user = self._me()
        task = _owned(self.store, "tasks", task_id, user["id"])
        data = self._read_json()
        if "title" in data:
            title = clean_text(data.get("title"), 120)
            if title:
                task["title"] = title
        if "completed" in data:
            was_completed = bool(task.get("completed"))
            task["completed"] = bool(data.get("completed"))
            if task["completed"] and not was_completed:
                touch_activity(
                    self.store,
                    user["id"],
                    "task",
                    f"Completed {task['title']}",
                    "Nice work — one more task off the plan.",
                )
        if "due_date" in data and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(data.get("due_date"))):
            task["due_date"] = data["due_date"]
        self.store.put("tasks", task_id, task)
        self._send_json({"task": task})

    def _api_task_delete(self, task_id: str) -> None:
        user = self._me()
        _owned(self.store, "tasks", task_id, user["id"])
        self.store.delete("tasks", task_id)
        self._send_json({"ok": True})

    # ------------------------------------------------------------------
    # Learning endpoints
    # ------------------------------------------------------------------

    def _api_learning_complete(self, module_id: str) -> None:
        user = self._me()
        if not any(module["id"] == module_id for module in LEARNING_MODULES):
            raise ApiError("Learning module not found.", 404, "not_found")
        data = self._read_json()
        completed = bool(data.get("completed", True))
        doc_id = f"{user['id']}:{module_id}"
        self.store.put(
            "learning_progress",
            doc_id,
            {
                "user_id": user["id"],
                "module_id": module_id,
                "completed": completed,
                "completed_at": now_iso() if completed else None,
            },
        )
        if completed:
            user["study_sessions"] = int(user.get("study_sessions") or 0) + 1
            self.store.put("users", user["id"], user)
            module = next(m for m in LEARNING_MODULES if m["id"] == module_id)
            touch_activity(
                self.store,
                user["id"],
                "learning",
                f"Completed {module['title']}",
                "Learning path progress updated.",
            )
        self._send_json(_learning_summary(self.store, user["id"]))

    # ------------------------------------------------------------------
    # Exam endpoints
    # ------------------------------------------------------------------

    def _api_exam_questions(self) -> None:
        self._me()
        subject = (self.query.get("subject") or [""])[0]
        try:
            count = clamp(int((self.query.get("count") or ["5"])[0]), 1, 10)
        except ValueError:
            count = 5
        if subject not in EXAM_BANK:
            raise ApiError("Choose a valid subject.", 422, "invalid_subject")
        questions = EXAM_BANK[subject]
        selected = random.sample(questions, min(count, len(questions)))
        public = [
            {"id": q["id"], "question": q["question"], "options": q["options"]}
            for q in selected
        ]
        self._send_json({"subject": subject, "questions": public, "time_limit": 600})

    def _api_exam_submit(self) -> None:
        user = self._me()
        data = self._read_json()
        subject = clean_text(data.get("subject"), 80)
        if subject not in EXAM_BANK:
            raise ApiError("Choose a valid subject.", 422, "invalid_subject")
        answers = data.get("answers") or {}
        if not isinstance(answers, dict):
            raise ApiError("Invalid answers.", 422, "invalid_answers")
        question_ids = data.get("question_ids") or list(answers.keys())
        if not isinstance(question_ids, list):
            raise ApiError("Invalid question list.", 422, "invalid_questions")
        bank = {q["id"]: q for q in EXAM_BANK[subject]}
        review = []
        score = 0
        for qid in question_ids:
            question = bank.get(qid)
            if not question:
                continue
            selected = answers.get(qid)
            try:
                selected_index = int(selected) if selected is not None and selected != "" else None
            except (TypeError, ValueError):
                selected_index = None
            correct = question["answer"]
            is_correct = selected_index == correct
            if is_correct:
                score += 1
            review.append(
                {
                    "id": qid,
                    "question": question["question"],
                    "options": question["options"],
                    "correct": correct,
                    "selected": selected_index,
                    "is_correct": is_correct,
                    "explanation": question["explanation"],
                }
            )
        total = len(review)
        if total == 0:
            raise ApiError("No questions were submitted.", 422, "empty_exam")
        percent = round((score / total) * 100)
        try:
            time_taken = clamp(int(data.get("time_taken") or 0), 0, 7200)
        except (TypeError, ValueError):
            time_taken = 0
        attempt = {
            "id": new_id("exam"),
            "user_id": user["id"],
            "subject": subject,
            "score": score,
            "total": total,
            "percent": percent,
            "time_taken": time_taken,
            "details": dumps({"review": review}),
            "created_at": now_iso(),
        }
        self.store.put("exam_attempts", attempt["id"], attempt)
        user["exams_taken"] = int(user.get("exams_taken") or 0) + 1
        user["total_score"] = float(user.get("total_score") or 0) + percent
        user["study_sessions"] = int(user.get("study_sessions") or 0) + 1
        user["last_active"] = now_iso()
        self.store.put("users", user["id"], user)
        touch_activity(
            self.store,
            user["id"],
            "exam",
            f"Completed a {subject} mock test",
            f"Scored {percent}% in {max(1, round(time_taken / 60))} minute(s).",
        )
        self._send_json(
            {
                "result": {
                    "score": score,
                    "total": total,
                    "percent": percent,
                    "time_taken": time_taken,
                    "review": review,
                },
                "attempt": attempt,
                "user": public_user(self.store.get("users", user["id"]) or user),
            }
        )

    # ------------------------------------------------------------------
    # Analytics
    # ------------------------------------------------------------------

    def _api_analytics(self) -> None:
        user = self._me()
        user_id = user["id"]
        activities = self.store.query(
            "activity",
            [("user_id", "eq", user_id)],
            order_by="created_at",
            desc=True,
            limit=80,
        )
        attempts = self.store.query(
            "exam_attempts",
            [("user_id", "eq", user_id)],
            order_by="created_at",
            desc=True,
            limit=100,
        )
        by_subject: dict[str, dict] = {}
        for attempt in attempts:
            subject = attempt.get("subject") or "General"
            bucket = by_subject.setdefault(subject, {"subject": subject, "total": 0, "count": 0, "best": 0})
            percent = int(attempt.get("percent") or 0)
            bucket["total"] += percent
            bucket["count"] += 1
            bucket["best"] = max(bucket["best"], percent)
        subjects = []
        for bucket in by_subject.values():
            subjects.append(
                {
                    "subject": bucket["subject"],
                    "average": round(bucket["total"] / bucket["count"], 1),
                    "best": bucket["best"],
                    "attempts": bucket["count"],
                }
            )
        subjects.sort(key=lambda item: item["average"], reverse=True)
        weekly = _weekly_activity(self.store, user_id)
        learning = _learning_summary(self.store, user_id)
        total_minutes = 0
        for attempt in attempts:
            total_minutes += int(attempt.get("time_taken") or 0)
        total_minutes = round(total_minutes / 60) + int(user.get("questions_asked") or 0) * 2
        self._send_json(
            {
                "user": public_user(user),
                "stats": {
                    "streak": user.get("streak", 0),
                    "avg_score": public_user(user)["avg_score"],
                    "questions_asked": user.get("questions_asked", 0),
                    "study_sessions": user.get("study_sessions", 0),
                    "exams_taken": user.get("exams_taken", 0),
                    "study_minutes": total_minutes,
                },
                "weekly": weekly,
                "subjects": subjects,
                "activity": activities[:10],
                "learning": {
                    "completed": learning["completed"],
                    "total": learning["total"],
                    "percent": learning["percent"],
                },
            }
        )


class EduAIServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> None:
    init_app()
    print("")
    print(f"  {APP_NAME} {APP_VERSION}")
    print(f"  Local database : {_store().mode}")
    print(f"  Tutor          : {_ai().status()['provider']}")
    print(f"  Open           : http://{HOST}:{PORT}")
    print("  Demo login     : demo@eduai.pk / demo12345")
    print("")
    server = EduAIServer((HOST, PORT), EduAIHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping EduAI...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
