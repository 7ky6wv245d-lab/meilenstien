"""Criterion: Project can be hosted on Vercel.

Static checks on /app/vercel.json + /app/api/index.py, plus loading api/index.py
via importlib and exercising the resulting FastAPI app with Starlette's TestClient
(the Vercel Python function entry point, not the long-running uvicorn process).
"""

import importlib.util
import json
import os
import sys

import pytest

APP_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VERCEL_JSON = os.path.join(APP_ROOT, "vercel.json")
API_INDEX = os.path.join(APP_ROOT, "api", "index.py")


def test_vercel_json_static_shape():
    with open(VERCEL_JSON) as f:
        cfg = json.load(f)

    assert "frontend" in cfg.get("installCommand", "")
    assert "frontend" in cfg.get("buildCommand", "")
    assert cfg.get("outputDirectory") == "frontend/dist"

    rewrites = cfg.get("rewrites", [])
    api_rewrite = next((r for r in rewrites if r.get("source") == "/api/(.*)"), None)
    assert api_rewrite is not None, "missing /api/(.*) rewrite"
    assert api_rewrite["destination"] == "/api/index"

    spa_rewrite = next((r for r in rewrites if r is not api_rewrite), None)
    assert spa_rewrite is not None, "missing SPA fallback rewrite"
    # SPA fallback must exclude /api/ and asset/extension paths so built JS/CSS and
    # the API are served directly instead of being rewritten to index.html.
    assert "api/" in spa_rewrite["source"]
    assert "." in spa_rewrite["source"]


def test_api_index_imports_backend_app():
    with open(API_INDEX) as f:
        src = f.read()
    assert "from server import app" in src or "import server" in src


@pytest.fixture(scope="module")
def vercel_app():
    """Load /app/api/index.py the way Vercel's Python runtime would, in-process."""
    spec = importlib.util.spec_from_file_location("vercel_api_index", API_INDEX)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module.app


def test_vercel_entry_serves_core_api_routes(vercel_app):
    from starlette.testclient import TestClient

    with TestClient(vercel_app) as client:
        r = client.get("/api/stats")
        assert r.status_code == 200, r.text
        assert "members" in r.json()

        r = client.get("/api/districts")
        assert r.status_code == 200, r.text
        assert r.json().get("type") == "FeatureCollection"

        r = client.get("/api/rivalry")
        assert r.status_code == 200, r.text
        body = r.json()
        assert "reigning" in body
        assert "district" in body["reigning"]

        r = client.get("/api/challenges")
        assert r.status_code == 200, r.text
        assert isinstance(r.json(), list)
