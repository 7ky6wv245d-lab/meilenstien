"""Criterion: /app/requirements.txt contains every third-party package the backend imports.

Walks backend/**/*.py (excluding the tests dir), collects top-level imports, maps
known stdlib + local-module names out, and checks every remaining third-party name
resolves to a distribution name present in /app/requirements.txt.
"""

import ast
import os
import re
import sys

APP_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BACKEND_DIR = os.path.join(APP_ROOT, "backend")
REQ_FILE = os.path.join(APP_ROOT, "requirements.txt")

# import-name -> distribution/requirements-line name it should map to
IMPORT_TO_DIST = {
    "fastapi": "fastapi",
    "starlette": "starlette",
    "pydantic": "pydantic",
    "motor": "motor",
    "pymongo": "pymongo",
    "dotenv": "dotenv",
    "multipart": "multipart",
    "requests": "requests",
    "httpx": "httpx",
    "jwt": "jwt",
    "cryptography": "cryptography",
    "reportlab": "reportlab",
}

STDLIB_OR_LOCAL = {
    "asyncio", "calendar", "collections", "contextlib", "csv", "datetime",
    "functools", "io", "json", "logging", "os", "pathlib", "random", "re",
    "secrets", "sys", "time", "typing", "urllib3", "uuid", "xml", "zipfile",
    "zoneinfo", "pytest", "pytest_asyncio",
    # local backend modules
    "clerk_auth", "lib", "models", "routers", "server",
}


def collect_top_level_imports():
    names = set()
    for dirpath, dirnames, filenames in os.walk(BACKEND_DIR):
        dirnames[:] = [d for d in dirnames if d not in ("tests", "__pycache__", "venv", ".venv")]
        for fn in filenames:
            if not fn.endswith(".py"):
                continue
            full = os.path.join(dirpath, fn)
            with open(full, encoding="utf-8") as f:
                try:
                    tree = ast.parse(f.read(), filename=full)
                except SyntaxError:
                    continue
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        names.add(alias.name.split(".")[0])
                elif isinstance(node, ast.ImportFrom):
                    if node.level and node.level > 0:
                        continue  # relative import -> local module
                    if node.module:
                        names.add(node.module.split(".")[0])
    return names


def test_requirements_cover_all_third_party_imports():
    assert os.path.isfile(REQ_FILE), "requirements.txt missing at /app/requirements.txt"
    with open(REQ_FILE) as f:
        req_text = f.read().lower()

    imports = collect_top_level_imports()
    third_party = sorted(n for n in imports if n not in STDLIB_OR_LOCAL)

    missing = []
    for name in third_party:
        dist = IMPORT_TO_DIST.get(name, name)
        if dist.lower() not in req_text:
            missing.append(name)

    assert not missing, (
        f"Backend imports not covered by /app/requirements.txt: {missing}. "
        f"Collected third-party imports: {third_party}"
    )

    # emergentintegrations/pandas explicitly must NOT be required for this backend
    for banned in ("emergentintegrations", "pandas"):
        assert banned not in req_text, f"requirements.txt unexpectedly requires {banned}"
