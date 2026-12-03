"""Character progression: XP from completed chapters and community life, levels, attributes, badges."""

from lib.db import db
from models.core import Attributes, Character

# XP needed to reach level 1..10 (index + 1).
LEVELS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200]
POST_XP, POST_CAP, KUDOS_XP = 10, 30, 2


def cert_xp(ctype: str, goal: float) -> int:
    if ctype == "cleanup":
        return 150  # care weighs most
    if ctype == "run":
        return int(60 + 10 * goal)
    return int(60 + goal / 1000 * 3)


def level_of(xp: int) -> tuple[int, int, int | None]:
    lvl = max(i + 1 for i, need in enumerate(LEVELS) if xp >= need)
    nxt = LEVELS[lvl] if lvl < len(LEVELS) else None
    return lvl, LEVELS[lvl - 1], nxt


async def _raw(user_ids: list[str]) -> dict[str, dict]:
    out = {u: {"xp": 0, "km": 0.0, "steps": 0, "cleanups": 0, "certs": 0, "posts": 0, "kudos": 0} for u in user_ids}
    async for c in db.certificates.find({"user_id": {"$in": user_ids}},
                                        {"_id": 0, "user_id": 1, "challenge_type": 1, "goal": 1}):
        s = out[c["user_id"]]
        s["certs"] += 1
        s["xp"] += cert_xp(c["challenge_type"], c["goal"])
        if c["challenge_type"] == "run":
            s["km"] += c["goal"]
        elif c["challenge_type"] == "steps":
            s["steps"] += int(c["goal"])
        else:
            s["cleanups"] += 1
    async for r in db.posts.aggregate([
        {"$match": {"user_id": {"$in": user_ids}, "hidden": False}},
        {"$group": {"_id": "$user_id", "n": {"$sum": 1}, "k": {"$sum": {"$size": {"$ifNull": ["$kudos", []]}}}}},
    ]):
        s = out[r["_id"]]
        s["posts"], s["kudos"] = r["n"], r["k"]
        s["xp"] += min(r["n"], POST_CAP) * POST_XP + r["k"] * KUDOS_XP
    return out


async def levels_for(user_ids: list[str]) -> dict[str, int]:
    raw = await _raw(list(set(user_ids)))
    return {u: level_of(s["xp"])[0] for u, s in raw.items()}


async def level_for(user_id: str) -> int:
    return (await levels_for([user_id]))[user_id]


async def character(user_id: str) -> Character:
    s = (await _raw([user_id]))[user_id]
    lvl, floor, nxt = level_of(s["xp"])
    done = await db.participations.find({"user_id": user_id, "completed": True}, {"_id": 0, "challenge_id": 1}).to_list(500)
    districts = sorted({c["district"] for c in await db.challenges.find(
        {"id": {"$in": [d["challenge_id"] for d in done]}, "district": {"$ne": None}}, {"_id": 0, "district": 1}).to_list(500)})
    earned = {
        "first_chapter": s["certs"] >= 1,
        "first_cleanup": s["cleanups"] >= 1,
        "marathon": s["km"] >= 42,
        "steps_100k": s["steps"] >= 100_000,
        "three_districts": len(districts) >= 3,
        "voice": s["posts"] >= 1,
        "beloved": s["kudos"] >= 10,
        "explorer": s["certs"] >= 5,
    }
    return Character(
        level=lvl, xp=s["xp"], level_floor=floor, next_level=nxt,
        attributes=Attributes(stamina=min(100, int(s["km"] * 2)), care=min(100, s["cleanups"] * 20),
                              persistence=min(100, int(s["steps"] / 3000)),
                              community=min(100, s["posts"] * 5 + s["kudos"] * 2)),
        badges=[k for k, v in earned.items() if v], districts=districts,
    )
