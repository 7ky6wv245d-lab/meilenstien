"""Members: roles (code), personas (game names + character portraits), auth dependencies."""

import os
import random
from datetime import datetime, timezone

import requests
from fastapi import Depends, HTTPException, Request
from pymongo import ReturnDocument
from starlette.concurrency import run_in_threadpool

from clerk_auth import require_user
from lib.db import db

# The role list is code, so every publish ships it to Live. Highest first; keep `admin`.
ROLES = ["admin", "member"]
DEFAULT_ROLE = "member"
RETIRED_ROLES: dict[str, str] = {}
RANK = {r: len(ROLES) - i for i, r in enumerate(ROLES)}

ENV = "live" if os.environ.get("CLERK_PUBLISHABLE_KEY", "").startswith("pk_live_") else "preview"
IN_ENV = {"env": {"$in": [ENV, None]}}

_IMG = "https://static.prod-images.emergentagent.com/jobs/dc66609f-945c-4290-98b5-2458064d7e97/images/"
PORTRAITS = [
    _IMG + "cad77a58157625b50d79f529e2123efd69a06d34c370e252f9f07ed4c4f453ad.jpeg",  # wanderer
    _IMG + "26c8844623855db608ffc1406e6efd2c8f0bd1f2dba4dc23e13b994b5e8f8a5b.jpeg",  # guardian
    _IMG + "f7873016be5370aff789184e25532f708105ad4248420bbeab96cae8d267b404.jpeg",  # falcon
    _IMG + "9be94b82f47e0c67f545f234e47f477dcacb8328d46aa6a5882c0e7df04edf10.jpeg",  # alchemist
    _IMG + "f8ebefb2b176e20f730098fb52a1a1f68d3ca5a8b2c6f587b1643a361ac2f263.jpeg",  # courier
    _IMG + "e308094b7177cb31a74702f28655eecdcc528aa8833d1687eca56fdc864d8bbd.jpeg",  # gardener
    _IMG + "f71073fdad1942e383d26b1d2d1e90b170175eb173cce18bfa46b30c293e9db9.jpeg",  # ferryman
    _IMG + "264aacda89e5998c175898d9e16297903a0809df005bbdefc089858901af3752.jpeg",  # bard
]

# Title -> portrait index, so the name and the character image belong together.
TITLES = [
    ("Wanderer", 0), ("Pilgerin", 0), ("Hüterin", 1), ("Waldwächter", 1),
    ("Falke", 2), ("Läuferin", 2), ("Alchemist", 3), ("Sternenleserin", 3),
    ("Kurier", 4), ("Herold", 4), ("Gärtnerin", 5), ("Weberin", 5),
    ("Fährmann", 6), ("Lotse", 6), ("Barde", 7), ("Chronistin", 7),
]
PLACES = [
    "vom Tempelhof", "des Tiergartens", "der Spree", "von Kreuzberg", "des Grunewalds",
    "von Treptow", "vom Mauerweg", "der Havel", "von Neukölln", "vom Wedding",
    "des Plänterwalds", "von Friedrichshain", "vom Müggelsee", "von Moabit",
]
ROMAN = ["II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"]


async def generate_persona() -> tuple[str, str]:
    """A unique old-world game name + its character portrait."""
    combos = [(t, p, i) for t, i in TITLES for p in PLACES]
    random.shuffle(combos)
    for suffix in [""] + [f" {r}" for r in ROMAN]:
        for title, place, idx in combos[:40]:
            name = f"{title} {place}{suffix}"
            if not await db.users.find_one({"game_name": name}, {"_id": 1}):
                return name, PORTRAITS[idx]
    title, idx = random.choice(TITLES)
    return f"{title} {random.choice(PLACES)} {random.randint(11, 999)}", PORTRAITS[idx]


def effective_role(role) -> str:
    role = RETIRED_ROLES.get(role, role)
    return role if role in ROLES else DEFAULT_ROLE


def _is_admin_email(user_id: str) -> bool:
    admins = {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}
    if not admins:
        return False
    r = requests.get(f"https://api.clerk.com/v1/users/{user_id}", timeout=10,
                     headers={"Authorization": f"Bearer {os.environ['CLERK_SECRET_KEY']}", "User-Agent": "emergent-app"})
    r.raise_for_status()
    return any(e["email_address"].lower() in admins and (e.get("verification") or {}).get("status") == "verified"
               for e in r.json()["email_addresses"])


async def current_member(user: dict = Depends(require_user)) -> dict:
    uid = user["user_id"]
    member = await db.users.find_one({"user_id": uid}, {"_id": 0})
    if member is None or not member.get("role"):
        role = "admin" if await run_in_threadpool(_is_admin_email, uid) else DEFAULT_ROLE
        await db.users.update_one({"user_id": uid, "role": {"$in": [None, ""]}}, {"$set": {"role": role}})
        member = await db.users.find_one_and_update(
            {"user_id": uid}, {"$setOnInsert": {"user_id": uid, "role": role}},
            upsert=True, projection={"_id": 0}, return_document=ReturnDocument.AFTER)
    if not member.get("game_name"):
        name, avatar = await generate_persona()
        await db.users.update_one({"user_id": uid}, {"$set": {
            "game_name": name, "avatar": avatar, "lang": "de",
            "created_at": datetime.now(timezone.utc)}})
        member = {**member, "game_name": name, "avatar": avatar, "lang": "de"}
    if member.get("env") != ENV:
        await db.users.update_one({"user_id": uid}, {"$set": {"env": ENV}})
    return {**member, "env": ENV, "role": effective_role(member["role"])}


async def optional_member(request: Request) -> dict | None:
    """The signed-in member if a valid bearer token was sent, else None (public pages)."""
    if not request.headers.get("authorization", "").lower().startswith("bearer "):
        return None
    try:
        user = require_user(request)
    except HTTPException:
        return None
    return await current_member(user)


def require_role(*roles: str):
    async def check(member: dict = Depends(current_member)) -> dict:
        if member["role"] not in roles:
            raise HTTPException(status_code=403, detail="Not allowed")
        return member
    return check


def persona(member: dict) -> dict:
    return {"game_name": member.get("game_name", ""), "avatar": member.get("avatar", PORTRAITS[0])}
