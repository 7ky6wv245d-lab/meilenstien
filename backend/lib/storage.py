"""Emergent object storage: community photo uploads (served back through /api/files)."""

import logging
import os

import requests

STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
APP_NAME = "meilenstein"
logger = logging.getLogger(__name__)
_storage_key: str | None = None


def init_storage(force: bool = False) -> str:
    global _storage_key
    if _storage_key and not force:
        return _storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": os.environ.get("EMERGENT_LLM_KEY")}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key


def _call(method: str, path: str, **kw) -> requests.Response:
    for attempt in range(2):
        key = init_storage(force=attempt > 0)
        headers = {"X-Storage-Key": key, **kw.pop("headers", {})}
        resp = requests.request(method, f"{STORAGE_URL}/objects/{path}", headers=headers, timeout=120, **kw)
        if resp.status_code == 404 and attempt == 0 and method == "PUT":
            continue
        resp.raise_for_status()
        return resp
    raise RuntimeError("storage unavailable")


def put_object(path: str, data: bytes, content_type: str) -> dict:
    return _call("PUT", path, data=data, headers={"Content-Type": content_type}).json()


def get_object(path: str) -> tuple[bytes, str]:
    resp = _call("GET", path)
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")
