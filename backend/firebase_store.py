"""Firebase Firestore storage using only the Python standard library.

No `firebase-admin` package is required. The adapter authenticates with a
Firebase/Google service-account JSON file (RS256 JWT -> OAuth2 access token)
and then talks to the Firestore REST API.

Drop your service-account file at `backend/firebase-service-account.json`
(or set FIREBASE_SERVICE_ACCOUNT) and the app switches from SQLite to Firebase
automatically.
"""

from __future__ import annotations

import base64
import hashlib
import json
import threading
import time
from typing import Any, Iterable
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from config import FIREBASE_COLLECTION_PREFIX, FIREBASE_PROJECT_ID
from storage import BaseStore
from utils import json_safe


class FirebaseError(RuntimeError):
    def __init__(self, message: str, status: int = 0):
        super().__init__(message)
        self.status = status


# ---------------------------------------------------------------------------
# Minimal DER / RSA-SHA256 signing (for the Google OAuth2 JWT flow)
# ---------------------------------------------------------------------------


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _read_length(data: bytes, index: int) -> tuple[int, int]:
    if index >= len(data):
        raise ValueError("Unexpected end of DER data")
    first = data[index]
    index += 1
    if first & 0x80 == 0:
        return first, index
    count = first & 0x7F
    if count == 0 or index + count > len(data):
        raise ValueError("Invalid DER length")
    return int.from_bytes(data[index : index + count], "big"), index + count


def _read_tlv(data: bytes, index: int) -> tuple[int, bytes, int]:
    if index >= len(data):
        raise ValueError("Unexpected end of DER data")
    tag = data[index]
    index += 1
    length, index = _read_length(data, index)
    end = index + length
    if end > len(data):
        raise ValueError("Invalid DER value")
    return tag, data[index:end], end


def _read_integer(data: bytes, index: int) -> tuple[int, int]:
    tag, value, index = _read_tlv(data, index)
    if tag != 0x02:
        raise ValueError("Expected DER INTEGER")
    return int.from_bytes(value, "big", signed=False), index


def _read_sequence(data: bytes) -> bytes:
    tag, value, _ = _read_tlv(data, 0)
    if tag != 0x30:
        raise ValueError("Expected DER SEQUENCE")
    return value


def _parse_rsa_key(pem: str) -> tuple[int, int]:
    """Return (modulus, private_exponent) from a PKCS#1 or PKCS#8 PEM key."""
    lines = [line.strip() for line in (pem or "").strip().splitlines()]
    body = "".join(line for line in lines if line and not line.startswith("-----"))
    der = base64.b64decode(body)
    outer = _read_sequence(der)

    # PKCS#8: SEQUENCE { INTEGER, SEQUENCE algorithm, OCTET STRING key }
    _, index = _read_integer(outer, 0)
    second_tag, _, _ = _read_tlv(outer, index)
    if second_tag == 0x30:
        _, octets, _ = _read_tlv(outer, index)
        inner_tag, inner, _ = _read_tlv(octets, 0)
        if inner_tag != 0x30:
            raise ValueError("Invalid PKCS#8 private key")
        rsa = inner
    else:
        rsa = outer

    # PKCS#1: SEQUENCE { version, n, e, d, p, q, ... }
    _, index = _read_integer(rsa, 0)
    n, index = _read_integer(rsa, index)
    _, index = _read_integer(rsa, index)  # public exponent
    d, index = _read_integer(rsa, index)
    return n, d


def _rs256_sign(message: bytes, n: int, d: int) -> bytes:
    key_len = (n.bit_length() + 7) // 8
    digest = hashlib.sha256(message).digest()
    # DER prefix for SHA-256 DigestInfo
    digest_info = bytes.fromhex("3031300d060960864801650304020105000420") + digest
    padding_len = key_len - len(digest_info) - 3
    if padding_len < 8:
        raise ValueError("RSA key is too small")
    encoded = b"\x00\x01" + (b"\xff" * padding_len) + b"\x00" + digest_info
    signature = pow(int.from_bytes(encoded, "big"), d, n)
    return signature.to_bytes(key_len, "big")


class GoogleServiceAccount:
    def __init__(self, credentials: dict):
        self.client_email = credentials.get("client_email", "")
        self.private_key = credentials.get("private_key", "")
        self.project_id = credentials.get("project_id") or FIREBASE_PROJECT_ID
        self.token_uri = credentials.get("token_uri", "https://oauth2.googleapis.com/token")
        if not self.client_email or not self.private_key or not self.project_id:
            raise FirebaseError("Service account JSON is missing required fields")
        self._n, self._d = _parse_rsa_key(self.private_key)
        self._token: str | None = None
        self._expires_at = 0.0
        self._lock = threading.Lock()

    def access_token(self, scope: str = "https://www.googleapis.com/auth/datastore") -> str:
        with self._lock:
            if self._token and time.time() < self._expires_at - 60:
                return self._token
            issued_at = int(time.time())
            header = {"alg": "RS256", "typ": "JWT"}
            claims = {
                "iss": self.client_email,
                "scope": scope,
                "aud": self.token_uri,
                "iat": issued_at,
                "exp": issued_at + 3600,
            }
            signing_input = (
                _b64url(json.dumps(header, separators=(",", ":")).encode()) + "." +
                _b64url(json.dumps(claims, separators=(",", ":")).encode())
            )
            signature = _rs256_sign(signing_input.encode("ascii"), self._n, self._d)
            assertion = signing_input + "." + _b64url(signature)
            payload = urlencode(
                {
                    "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                    "assertion": assertion,
                }
            ).encode()
            request = Request(
                self.token_uri,
                data=payload,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                method="POST",
            )
            try:
                with urlopen(request, timeout=30) as response:
                    data = json.loads(response.read().decode("utf-8"))
            except HTTPError as exc:
                detail = exc.read().decode("utf-8", errors="replace")[:400]
                raise FirebaseError(f"Google token request failed ({exc.code}): {detail}", exc.code) from exc
            except URLError as exc:
                raise FirebaseError(f"Google token request failed: {exc.reason}") from exc
            token = data.get("access_token")
            if not token:
                raise FirebaseError("Google token response did not include an access token")
            self._token = token
            self._expires_at = time.time() + int(data.get("expires_in", 3600))
            return token


# ---------------------------------------------------------------------------
# Firestore value encoding
# ---------------------------------------------------------------------------


def _encode_value(value: Any) -> dict:
    value = json_safe(value)
    if value is None:
        return {"nullValue": None}
    if isinstance(value, bool):
        return {"booleanValue": value}
    if isinstance(value, int):
        return {"integerValue": str(value)}
    if isinstance(value, float):
        return {"doubleValue": value}
    if isinstance(value, str):
        return {"stringValue": value}
    if isinstance(value, (list, tuple)):
        return {"arrayValue": {"values": [_encode_value(item) for item in value]}}
    if isinstance(value, dict):
        return {
            "mapValue": {
                "fields": {key: _encode_value(item) for key, item in value.items()}
            }
        }
    return {"stringValue": str(value)}


def _decode_value(value: dict) -> Any:
    if "nullValue" in value:
        return None
    if "booleanValue" in value:
        return bool(value["booleanValue"])
    if "integerValue" in value:
        return int(value["integerValue"])
    if "doubleValue" in value:
        return float(value["doubleValue"])
    if "stringValue" in value:
        return value["stringValue"]
    if "timestampValue" in value:
        return value["timestampValue"]
    if "arrayValue" in value:
        return [_decode_value(item) for item in value["arrayValue"].get("values", [])]
    if "mapValue" in value:
        return {
            key: _decode_value(item)
            for key, item in value["mapValue"].get("fields", {}).items()
        }
    return None


def _decode_fields(fields: dict | None) -> dict:
    return {key: _decode_value(value) for key, value in (fields or {}).items()}


class FirestoreStore(BaseStore):
    mode = "firebase"

    def __init__(self, credentials: dict):
        self.account = GoogleServiceAccount(credentials)
        self.project_id = self.account.project_id or FIREBASE_PROJECT_ID
        if not self.project_id:
            raise FirebaseError("Firebase project ID is missing")
        self.prefix = FIREBASE_COLLECTION_PREFIX.strip() or "eduai"
        self.base = (
            "https://firestore.googleapis.com/v1/projects/"
            f"{quote(self.project_id, safe='')}/databases/(default)/documents"
        )

    def _collection(self, collection: str) -> str:
        return f"{self.prefix}_{collection}" if self.prefix else collection

    def _doc_path(self, collection: str, doc_id: str) -> str:
        return f"{self._collection(collection)}/{quote(doc_id, safe='')}"

    def _request(self, method: str, path: str, payload: dict | None = None, params: dict | None = None) -> dict:
        url = f"{self.base}/{path.lstrip('/')}"
        if params:
            url += "?" + urlencode(params, doseq=True)
        body = json.dumps(payload).encode("utf-8") if payload is not None else None
        request = Request(
            url,
            data=body,
            headers={
                "Authorization": f"Bearer {self.account.access_token()}",
                "Content-Type": "application/json",
            },
            method=method,
        )
        try:
            with urlopen(request, timeout=30) as response:
                raw = response.read().decode("utf-8")
                return json.loads(raw) if raw else {}
        except HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:500]
            raise FirebaseError(f"Firestore request failed ({exc.code}): {detail}", exc.code) from exc
        except URLError as exc:
            raise FirebaseError(f"Firestore request failed: {exc.reason}") from exc

    @staticmethod
    def _doc_from_response(doc: dict) -> dict:
        name = doc.get("name", "")
        doc_id = name.split("/")[-1]
        data = _decode_fields(doc.get("fields"))
        return {**data, "id": doc_id}

    def get(self, collection: str, doc_id: str) -> dict | None:
        try:
            response = self._request("GET", self._doc_path(collection, doc_id))
        except FirebaseError as exc:
            if exc.status == 404:
                return None
            raise
        return self._doc_from_response(response)

    def put(self, collection: str, doc_id: str, data: dict) -> dict:
        fields = {key: _encode_value(value) for key, value in data.items() if key != "id"}
        params = {"updateMask.fieldPaths": list(fields.keys())}
        response = self._request(
            "PATCH",
            self._doc_path(collection, doc_id),
            payload={"fields": fields},
            params=params,
        )
        result = self._doc_from_response(response)
        return result

    def delete(self, collection: str, doc_id: str) -> None:
        try:
            self._request("DELETE", self._doc_path(collection, doc_id))
        except FirebaseError as exc:
            if exc.status != 404:
                raise

    def query(
        self,
        collection: str,
        filters: Iterable[tuple[str, str, Any]] | None = None,
        order_by: str | None = None,
        desc: bool = False,
        limit: int | None = None,
    ) -> list[dict]:
        filters = list(filters or [])
        structured: dict[str, Any] = {"from": [{"collectionId": self._collection(collection)}]}
        if filters:
            field_filters = []
            for field, op, value in filters:
                op_map = {
                    "eq": "EQUAL",
                    "ne": "NOT_EQUAL",
                    "in": "IN",
                    "gt": "GREATER_THAN",
                    "gte": "GREATER_THAN_OR_EQUAL",
                    "lt": "LESS_THAN",
                    "lte": "LESS_THAN_OR_EQUAL",
                }
                if op not in op_map:
                    raise FirebaseError(f"Unsupported Firestore filter: {op}", 400)
                field_filters.append(
                    {
                        "fieldFilter": {
                            "field": {"fieldPath": field},
                            "op": op_map[op],
                            "value": _encode_value(value),
                        }
                    }
                )
            if len(field_filters) == 1:
                structured["where"] = field_filters[0]
            else:
                structured["where"] = {
                    "compositeFilter": {"op": "AND", "filters": field_filters}
                }
        if order_by:
            structured["orderBy"] = [
                {
                    "field": {"fieldPath": order_by},
                    "direction": "DESCENDING" if desc else "ASCENDING",
                }
            ]
        if limit is not None:
            structured["limit"] = max(0, int(limit))
        response = self._request(
            "POST",
            ":runQuery",
            payload={"structuredQuery": structured},
        )
        # runQuery returns a list of {document: ...} objects.
        docs: list[dict] = []
        for item in response if isinstance(response, list) else response.get("documents", []):
            if isinstance(item, dict) and item.get("document"):
                docs.append(self._doc_from_response(item["document"]))
        return docs
