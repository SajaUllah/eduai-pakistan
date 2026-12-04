"""Authentication, sessions, profiles and streak helpers."""

from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
from datetime import timedelta
from typing import Any

from config import SESSION_DAYS
from storage import BaseStore
from utils import (
    ApiError,
    clean_text,
    day_key,
    is_email,
    new_id,
    now,
    now_iso,
    parse_iso,
)

PASSWORD_ITERATIONS = 240_000
ALLOWED_PREPARING = {
    "BSAI": "BS Artificial Intelligence",
    "BSCS": "BS Computer Science",
    "BSSE": "BS Software Engineering",
    "BSDS": "BS Data Science",
}
PLAN_LIMITS = {
    "Free": 10,
    "Premium": 9999,
    "Exam Prep": 9999,
}


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _unb64(value: str) -> bytes:
    return base64.b64decode(value.encode("ascii"))


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS)
    return f"pbkdf2_sha256${PASSWORD_ITERATIONS}${_b64(salt)}${_b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, iterations, salt, expected = stored.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            _unb64(salt),
            int(iterations),
        )
        return hmac.compare_digest(digest, _unb64(expected))
    except (ValueError, TypeError):
        return False


def normalize_email(email: str) -> str:
    return (email or "").strip().lower()


def find_user_by_email(store: BaseStore, email: str) -> dict | None:
    users = store.query("users", [("email", "eq", normalize_email(email))], limit=1)
    return users[0] if users else None


def find_user_by_id(store: BaseStore, user_id: str) -> dict | None:
    return store.get("users", user_id)


def public_user(user: dict) -> dict:
    questions = int(user.get("questions_asked") or 0)
    sessions_used = int(user.get("sessions_used") or 0)
    exams = int(user.get("exams_taken") or 0)
    total_score = float(user.get("total_score") or 0)
    plan = user.get("plan") or "Free"
    limit = PLAN_LIMITS.get(plan, 10)
    return {
        "id": user.get("id"),
        "name": user.get("name") or "Student",
        "email": user.get("email") or "",
        "initials": _initials(user.get("name") or "Student"),
        "preparing_for": user.get("preparing_for") or "BSCS",
        "preparing_for_label": ALLOWED_PREPARING.get(user.get("preparing_for") or "BSCS", "BS Computer Science"),
        "plan": plan,
        "streak": int(user.get("streak") or 0),
        "questions_asked": questions,
        "sessions_used": sessions_used,
        "study_sessions": int(user.get("study_sessions") or 0),
        "exams_taken": exams,
        "total_score": total_score,
        "avg_score": round(total_score / exams, 1) if exams else 0,
        "sessions_limit": limit,
        "sessions_left": max(0, limit - sessions_used) if limit < 9999 else 9999,
        "created_at": user.get("created_at"),
        "last_active": user.get("last_active"),
    }


def _initials(name: str) -> str:
    parts = [p for p in name.split() if p]
    if not parts:
        return "E"
    if len(parts) == 1:
        return parts[0][0].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def validate_registration(name: str, email: str, password: str, preparing_for: str) -> tuple[str, str, str, str]:
    name = clean_text(name, 80)
    email = normalize_email(email)
    preparing_for = (preparing_for or "BSCS").strip().upper()
    if len(name) < 2:
        raise ApiError("Please enter your full name.", 422, "invalid_name")
    if not is_email(email):
        raise ApiError("Please enter a valid email address.", 422, "invalid_email")
    if len(password or "") < 8:
        raise ApiError("Password must be at least 8 characters long.", 422, "weak_password")
    if len(password) > 128:
        raise ApiError("Password is too long.", 422, "invalid_password")
    if preparing_for not in ALLOWED_PREPARING:
        preparing_for = "BSCS"
    return name, email, password, preparing_for


def register_user(
    store: BaseStore,
    name: str,
    email: str,
    password: str,
    preparing_for: str = "BSCS",
) -> dict:
    name, email, password, preparing_for = validate_registration(name, email, password, preparing_for)
    if find_user_by_email(store, email):
        raise ApiError("An account with this email already exists.", 409, "email_taken")
    user_id = new_id("usr")
    timestamp = now_iso()
    user = {
        "id": user_id,
        "name": name,
        "email": email,
        "password_hash": hash_password(password),
        "preparing_for": preparing_for,
        "plan": "Free",
        "streak": 1,
        "questions_asked": 0,
        "sessions_used": 0,
        "study_sessions": 0,
        "exams_taken": 0,
        "total_score": 0,
        "created_at": timestamp,
        "last_active": timestamp,
    }
    store.put("users", user_id, user)
    return user


def create_session(store: BaseStore, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    created = now()
    session = {
        "user_id": user_id,
        "created_at": created.isoformat().replace("+00:00", "Z"),
        "expires_at": (created + timedelta(days=SESSION_DAYS)).isoformat().replace("+00:00", "Z"),
    }
    store.put("sessions", token_hash, session)
    return token


def session_user(store: BaseStore, token: str | None) -> dict | None:
    if not token:
        return None
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    session = store.get("sessions", token_hash)
    if not session:
        return None
    expires = parse_iso(session.get("expires_at"))
    if expires and expires < now():
        store.delete("sessions", token_hash)
        return None
    user = store.get("users", session.get("user_id", ""))
    return user


def destroy_session(store: BaseStore, token: str | None) -> None:
    if not token:
        return
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    store.delete("sessions", token_hash)


def authenticate(store: BaseStore, email: str, password: str) -> dict:
    user = find_user_by_email(store, email)
    if not user or not verify_password(password or "", user.get("password_hash", "")):
        raise ApiError("Incorrect email or password.", 401, "invalid_credentials")
    return user


def compute_streak(store: BaseStore, user_id: str) -> int:
    activities = store.query(
        "activity",
        [("user_id", "eq", user_id)],
        order_by="created_at",
        desc=True,
        limit=500,
    )
    if not activities:
        return 0
    dates = {day_key(item.get("created_at")) for item in activities if item.get("created_at")}
    if not dates:
        return 0
    today = now().date()
    # A student keeps yesterday's streak until the current day is over.
    cursor = today if today.isoformat() in dates else today - timedelta(days=1)
    streak = 0
    while cursor.isoformat() in dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def touch_activity(
    store: BaseStore,
    user_id: str,
    activity_type: str,
    title: str,
    detail: str = "",
) -> dict:
    timestamp = now_iso()
    activity = {
        "user_id": user_id,
        "type": activity_type,
        "title": clean_text(title, 160),
        "detail": clean_text(detail, 500),
        "created_at": timestamp,
        "date": today_key(timestamp),
    }
    store.put("activity", new_id("act"), activity)
    user = store.get("users", user_id)
    if user:
        user["last_active"] = timestamp
        user["streak"] = compute_streak(store, user_id)
        store.put("users", user_id, user)
    return activity


def today_key(value: str | None = None) -> str:
    parsed = parse_iso(value) if value else now()
    return (parsed or now()).date().isoformat()


def update_user(store: BaseStore, user_id: str, changes: dict[str, Any]) -> dict:
    user = store.get("users", user_id)
    if not user:
        raise ApiError("User not found.", 404, "user_not_found")
    for key, value in changes.items():
        if key in {"id", "password_hash", "created_at", "email"}:
            continue
        user[key] = value
    user["last_active"] = now_iso()
    return store.put("users", user_id, user)


def change_password(store: BaseStore, user: dict, current_password: str, new_password: str) -> None:
    if not verify_password(current_password or "", user.get("password_hash", "")):
        raise ApiError("Current password is incorrect.", 403, "invalid_password")
    if len(new_password or "") < 8:
        raise ApiError("New password must be at least 8 characters long.", 422, "weak_password")
    user["password_hash"] = hash_password(new_password)
    store.put("users", user["id"], user)
