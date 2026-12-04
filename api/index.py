"""Vercel serverless entry: serves the whole FastAPI backend (backend/server.py) under /api."""

import os
import sys

BACKEND = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend")
sys.path.insert(0, BACKEND)
os.chdir(BACKEND)  # relative paths (data/bezirke.geojson, .env) resolve like on a normal server

from server import app  # noqa: E402,F401  — Vercel's Python runtime serves this ASGI app
