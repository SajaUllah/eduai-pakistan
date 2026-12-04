"""Environment and path configuration for EduAI Pakistan."""

from __future__ import annotations

import json
import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
SQLITE_PATH = DATA_DIR / "eduai.db"
DEFAULT_FIREBASE_FILE = BASE_DIR / "firebase-service-account.json"


def _load_dotenv(path: Path) -> None:
    """Tiny .env loader so the project stays dependency-free."""
    if not path.exists():
        return
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError:
        return
    for raw in lines:
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if value and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        os.environ.setdefault(key, value)


_load_dotenv(BASE_DIR / ".env")


def _as_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))
DEBUG = _as_bool("DEBUG", True)

APP_NAME = "EduAI Pakistan"
APP_VERSION = "1.0.0"

SESSION_COOKIE = "eduai_session"
SESSION_DAYS = int(os.getenv("SESSION_DAYS", "30"))
MAX_BODY_BYTES = int(os.getenv("MAX_BODY_BYTES", str(8 * 1024 * 1024)))
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(4 * 1024 * 1024)))

# Firebase: either the path to a service-account JSON file, the JSON itself,
# or Google's standard GOOGLE_APPLICATION_CREDENTIALS variable.
FIREBASE_SERVICE_ACCOUNT = os.getenv("FIREBASE_SERVICE_ACCOUNT", "")
GOOGLE_APPLICATION_CREDENTIALS = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "")
FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "")
FIREBASE_COLLECTION_PREFIX = os.getenv("FIREBASE_COLLECTION_PREFIX", "eduai")

# AI providers. The app always works without a key by using the built-in tutor.
AI_PROVIDER = os.getenv("AI_PROVIDER", "auto").strip().lower()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
AI_TIMEOUT = int(os.getenv("AI_TIMEOUT", "45"))


def firebase_credentials() -> dict | None:
    """Return service-account credentials when they have been configured."""
    raw = FIREBASE_SERVICE_ACCOUNT.strip()
    if raw:
        if raw.startswith("{"):
            try:
                return json.loads(raw)
            except json.JSONDecodeError:
                return None
        path = Path(raw)
        if not path.is_absolute():
            path = ROOT_DIR / path
        if path.exists():
            try:
                return json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                return None

    if GOOGLE_APPLICATION_CREDENTIALS:
        path = Path(GOOGLE_APPLICATION_CREDENTIALS)
        if path.exists():
            try:
                return json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                return None

    if DEFAULT_FIREBASE_FILE.exists():
        try:
            return json.loads(DEFAULT_FIREBASE_FILE.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None
    return None


def ensure_directories() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
