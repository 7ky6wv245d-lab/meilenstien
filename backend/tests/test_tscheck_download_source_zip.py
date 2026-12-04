"""Criterion: Downloadable source zip for local storage.

GET the public download endpoint and check it is a real zip containing the
hosting/deploy artifacts, while excluding secrets, node_modules, memory/ and
test_reports/.
"""

import io
import zipfile

import httpx

DOWNLOAD_URL = (
    "https://care-in-motion--6jqhbmgm.preview.emergentagent.com/"
    "download/meilenstein-1b6a2a7d6041802e.zip"
)

REQUIRED_ENTRIES = [
    "vercel.json",
    "api/index.py",
    "DEPLOY_VERCEL.md",
    "SELF_HOSTING.md",
    "backend/server.py",
    "frontend/src/App.tsx",
    "backend/.env.example",
]

FORBIDDEN_SUBSTRINGS = [
    "backend/.env",  # exact secret file (note: .env.example above is fine)
    "node_modules/",
    "memory/",
    "test_reports/",
]


def test_download_zip_is_valid_and_scoped():
    r = httpx.get(DOWNLOAD_URL, timeout=60.0, follow_redirects=True)
    assert r.status_code == 200, r.text[:200]
    assert "zip" in r.headers.get("content-type", "").lower()

    zf = zipfile.ZipFile(io.BytesIO(r.content))
    names = zf.namelist()

    for required in REQUIRED_ENTRIES:
        assert required in names, f"missing {required} in zip"

    for forbidden in FORBIDDEN_SUBSTRINGS:
        offenders = [n for n in names if n == forbidden or (forbidden.endswith("/") and n.startswith(forbidden))]
        # backend/.env must not be present, but backend/.env.example must be allowed
        if forbidden == "backend/.env":
            offenders = [n for n in names if n == "backend/.env"]
        assert not offenders, f"zip unexpectedly contains {forbidden}: {offenders[:5]}"
