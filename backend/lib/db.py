"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True),
              IndexModel([("game_name", ASCENDING)], name="game_name")],
    "challenges": [IndexModel([("id", ASCENDING)], name="id", unique=True),
                   IndexModel([("status", ASCENDING), ("start_date", ASCENDING)], name="status_start")],
    "participations": [IndexModel([("challenge_id", ASCENDING), ("user_id", ASCENDING)], name="ch_user", unique=True),
                       IndexModel([("user_id", ASCENDING), ("joined_at", DESCENDING)], name="user_joined")],
    "certificates": [IndexModel([("id", ASCENDING)], name="id", unique=True),
                     IndexModel([("user_id", ASCENDING), ("challenge_id", ASCENDING)], name="user_challenge", unique=True),
                     IndexModel([("user_id", ASCENDING), ("issued_at", DESCENDING)], name="user_issued")],
    "vouchers": [IndexModel([("code", ASCENDING)], name="code", unique=True),
                 IndexModel([("partner", ASCENDING), ("assigned_to", ASCENDING)], name="partner_assigned")],
    "posts": [IndexModel([("id", ASCENDING)], name="id", unique=True),
              IndexModel([("hidden", ASCENDING), ("created_at", DESCENDING)], name="hidden_created")],
    "promos": [IndexModel([("hidden", ASCENDING), ("created_at", DESCENDING)], name="hidden_created")],
    "files": [IndexModel([("storage_path", ASCENDING)], name="storage_path")],
    "step_days": [IndexModel([("user_id", ASCENDING), ("date", ASCENDING)], name="user_date", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
