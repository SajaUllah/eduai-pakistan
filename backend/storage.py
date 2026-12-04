"""Document storage abstraction.

The app uses a tiny document-store interface so the exact same application code
can run against SQLite (zero setup) or Firebase Firestore.
"""

from __future__ import annotations

import json
import sqlite3
import threading
from pathlib import Path
from typing import Any, Iterable

from config import SQLITE_PATH, ensure_directories
from utils import ApiError, dumps, json_safe


class BaseStore:
    mode = "local"

    def get(self, collection: str, doc_id: str) -> dict | None:
        raise NotImplementedError

    def put(self, collection: str, doc_id: str, data: dict) -> dict:
        raise NotImplementedError

    def delete(self, collection: str, doc_id: str) -> None:
        raise NotImplementedError

    def query(
        self,
        collection: str,
        filters: Iterable[tuple[str, str, Any]] | None = None,
        order_by: str | None = None,
        desc: bool = False,
        limit: int | None = None,
    ) -> list[dict]:
        raise NotImplementedError

    def count(self, collection: str, filters: Iterable[tuple[str, str, Any]] | None = None) -> int:
        return len(self.query(collection, filters=filters))


def _matches(doc: dict, filters: Iterable[tuple[str, str, Any]] | None) -> bool:
    if not filters:
        return True
    for field, op, expected in filters:
        actual = doc.get(field)
        if op == "eq":
            if actual != expected:
                return False
        elif op == "ne":
            if actual == expected:
                return False
        elif op == "in":
            if actual not in (expected or []):
                return False
        elif op == "gt":
            if actual is None or actual <= expected:
                return False
        elif op == "gte":
            if actual is None or actual < expected:
                return False
        elif op == "lt":
            if actual is None or actual >= expected:
                return False
        elif op == "lte":
            if actual is None or actual > expected:
                return False
        elif op == "contains":
            if expected not in (actual or ""):
                return False
        else:
            raise ApiError(f"Unsupported filter operator: {op}", 500)
    return True


class SQLiteStore(BaseStore):
    """A small JSON document store backed by SQLite.

    It keeps every collection in a single table and does filtering in Python.
    That is perfect for a classroom/demo project and removes any external
    service requirement while developing.
    """

    mode = "local"

    def __init__(self, path: Path | str = SQLITE_PATH):
        ensure_directories()
        self.path = str(path)
        self._lock = threading.RLock()
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        return conn

    def _init_db(self) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS documents (
                    collection TEXT NOT NULL,
                    id TEXT NOT NULL,
                    data TEXT NOT NULL,
                    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (collection, id)
                )
                """
            )
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_documents_collection ON documents(collection)"
            )

    def get(self, collection: str, doc_id: str) -> dict | None:
        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT data FROM documents WHERE collection = ? AND id = ?",
                (collection, doc_id),
            ).fetchone()
        if not row:
            return None
        try:
            data = json.loads(row["data"])
        except (TypeError, ValueError):
            return None
        return {**data, "id": doc_id}

    def put(self, collection: str, doc_id: str, data: dict) -> dict:
        payload = {k: json_safe(v) for k, v in data.items() if k != "id"}
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO documents (collection, id, data, updated_at)
                VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(collection, id) DO UPDATE SET
                    data = excluded.data,
                    updated_at = CURRENT_TIMESTAMP
                """,
                (collection, doc_id, json.dumps(payload, ensure_ascii=False, separators=(",", ":"))),
            )
        return {**payload, "id": doc_id}

    def delete(self, collection: str, doc_id: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                "DELETE FROM documents WHERE collection = ? AND id = ?",
                (collection, doc_id),
            )

    def query(
        self,
        collection: str,
        filters: Iterable[tuple[str, str, Any]] | None = None,
        order_by: str | None = None,
        desc: bool = False,
        limit: int | None = None,
    ) -> list[dict]:
        filters = list(filters or [])
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT id, data FROM documents WHERE collection = ?",
                (collection,),
            ).fetchall()
        docs: list[dict] = []
        for row in rows:
            try:
                data = json.loads(row["data"])
            except (TypeError, ValueError):
                continue
            doc = {**data, "id": row["id"]}
            if _matches(doc, filters):
                docs.append(doc)
        if order_by:
            docs.sort(
                key=lambda d: (d.get(order_by) is None, d.get(order_by)),
                reverse=desc,
            )
        if limit is not None:
            docs = docs[: max(0, int(limit))]
        return docs


def create_store() -> BaseStore:
    """Create the best available store, preferring Firebase when configured."""
    from config import firebase_credentials

    creds = firebase_credentials()
    if creds:
        try:
            from firebase_store import FirestoreStore

            store = FirestoreStore(creds)
            # Talking to Firestore here validates credentials at startup instead
            # of failing halfway through a user's first request.
            store.get(f"{store.prefix}_meta", "healthcheck")
            print(f"[EduAI] Database: Firebase Firestore ({store.project_id})")
            return store
        except Exception as exc:  # noqa: BLE001 - fallback is intentional
            print(f"[EduAI] Firebase unavailable ({exc}). Falling back to SQLite.")
    print(f"[EduAI] Database: local SQLite ({SQLITE_PATH})")
    return SQLiteStore()
