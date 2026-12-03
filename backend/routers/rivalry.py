"""District Rivalry: each calendar month the 12 Bezirke compete on points from finished chapters.
Clean-ups count most. The last finished month's winner wears the crest; past winners form the hall of champions."""

import calendar
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter

from lib.db import db
from lib.geo import centroid, districts
from models.core import Champion, Rivalry, RivalryRow

router = APIRouter()
TZ = ZoneInfo("Europe/Berlin")
POINTS = {"cleanup": 10, "run": 6, "steps": 4}


def _winner(rows: dict[str, RivalryRow]) -> RivalryRow | None:
    ranked = sorted((r for r in rows.values() if r.points > 0), key=lambda r: (-r.points, -r.cleanups, -r.members, r.district))
    return ranked[0] if ranked else None


def _champion(month: str, r: RivalryRow) -> Champion:
    lat, lng = centroid(r.district)
    return Champion(month=month, district=r.district, points=r.points, cleanups=r.cleanups, lat=lat, lng=lng)


_cache: dict = {"at": 0.0, "data": None}


_scan: dict = {"at": 0.0, "data": None}


async def _compute() -> tuple[datetime, dict[str, dict[str, RivalryRow]], dict[tuple[str, str], set]]:
    """Scores per month × district; cached 60 s (now is refreshed so month boundaries stay correct)."""
    if _scan["data"] is not None and time.monotonic() - _scan["at"] < 60:
        _, months, people = _scan["data"]
        return datetime.now(TZ), months, people
    data = await _scan_months()
    _scan.update(at=time.monotonic(), data=data)
    return data


async def _scan_months() -> tuple[datetime, dict[str, dict[str, RivalryRow]], dict[tuple[str, str], set]]:
    now = datetime.now(TZ)
    since = (now.replace(day=1) - timedelta(days=370)).astimezone(timezone.utc)
    chs = {c["id"]: c for c in await db.challenges.find({"district": {"$in": districts()}},
                                                        {"_id": 0, "id": 1, "district": 1, "type": 1}).to_list(2000)}
    months: dict[str, dict[str, RivalryRow]] = defaultdict(dict)
    people: dict[tuple[str, str], set] = defaultdict(set)
    async for p in db.participations.find({"completed": True, "completed_at": {"$gte": since}, "challenge_id": {"$in": list(chs)}},
                                          {"_id": 0, "challenge_id": 1, "user_id": 1, "completed_at": 1}):
        c = chs[p["challenge_id"]]
        at = p["completed_at"]
        at = (at if at.tzinfo else at.replace(tzinfo=timezone.utc)).astimezone(TZ)
        key = at.strftime("%Y-%m")
        row = months[key].setdefault(c["district"], RivalryRow(district=c["district"]))
        row.points += POINTS.get(c["type"], 0)
        row.cleanups += c["type"] == "cleanup"
        row.runs += c["type"] == "run"
        row.steps += c["type"] == "steps"
        people[(key, c["district"])].add(p["user_id"])
    for (key, d), users in people.items():
        months[key][d].members = len(users)
    return now, months, people


async def reigning_crew() -> tuple[str | None, set]:
    """The reigning district and the members who helped it win — they wear the crest this month.
    Cached for 60 s because portraits across the app ask for it."""
    if _cache["data"] is not None and time.monotonic() - _cache["at"] < 60:
        return _cache["data"]
    now, months, people = await _compute()
    # Same rule as /rivalry "reigning": the most recent finished month that has a winner.
    data: tuple[str | None, set] = (None, set())
    for m in sorted((m for m in months if m < now.strftime("%Y-%m")), reverse=True):
        if w := _winner(months[m]):
            data = (w.district, set(people[(m, w.district)]))
            break
    _cache.update(at=time.monotonic(), data=data)
    return data


@router.get("/rivalry", response_model=Rivalry)
async def rivalry():
    now, months, _ = await _compute()
    month = now.strftime("%Y-%m")
    last_day = calendar.monthrange(now.year, now.month)[1]
    current = {d: months[month].get(d, RivalryRow(district=d)) for d in districts()}
    standings = sorted(current.values(), key=lambda r: (-r.points, -r.cleanups, -r.members, r.district))
    champions = [_champion(m, w) for m in sorted((m for m in months if m < month), reverse=True)[:12]
                 if (w := _winner(months[m]))]
    return Rivalry(month=month, month_end=f"{month}-{last_day:02d}", days_left=last_day - now.day,
                   standings=standings, reigning=champions[0] if champions else None, champions=champions)
