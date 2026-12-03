"""Public social signals: Berlin district GeoJSON, per-district impact + pins, and the live activity ticker."""

from collections import defaultdict

from fastapi import APIRouter

from lib.db import db
from lib.geo import districts, geojson
from lib.progression import levels_for
from routers.rivalry import reigning_crew
from models.core import ActivityItem, DistrictImpact, Impact, MapPin

router = APIRouter()


@router.get("/districts")
async def district_shapes() -> dict:
    return geojson()


@router.get("/impact", response_model=Impact)
async def impact():
    chs = await db.challenges.find({"status": {"$in": ["open", "proposed", "archived"]}}, {"_id": 0}).to_list(1000)
    by_id = {c["id"]: c for c in chs}
    rows: dict[str, DistrictImpact] = {d: DistrictImpact(name=d) for d in districts()}
    for c in chs:
        if c.get("district") in rows and c["status"] == "open":
            rows[c["district"]].active_challenges += 1
    located = [cid for cid, c in by_id.items() if c.get("district") in rows]
    async for p in db.participations.find({"challenge_id": {"$in": located}},
                                          {"_id": 0, "challenge_id": 1, "progress": 1, "completed": 1}):
        c = by_id[p["challenge_id"]]
        r = rows[c["district"]]
        if p.get("completed"):
            r.completions += 1
            if c["type"] == "cleanup":
                r.cleanups += 1
        if c["type"] == "run":
            r.km = round(r.km + p.get("progress", 0), 1)
        elif c["type"] == "steps":
            r.steps += int(p.get("progress", 0))
    pins = [MapPin(id=c["id"], type=c["type"], title_de=c["title_de"], title_en=c["title_en"], lat=c["lat"],
                   lng=c["lng"], district=c.get("district"))
            for c in chs if c["status"] in ("open", "proposed") and c.get("lat") is not None and c.get("lng") is not None]
    return Impact(districts=list(rows.values()), pins=pins)


@router.get("/activity", response_model=list[ActivityItem])
async def activity(limit: int = 20):
    limit = max(1, min(limit, 50))
    done = await db.participations.find({"completed": True, "completed_at": {"$ne": None}}, {"_id": 0}) \
        .sort("completed_at", -1).to_list(limit)
    joined = await db.participations.find({"completed": False}, {"_id": 0}).sort("joined_at", -1).to_list(limit)
    events = [("completed", p, p["completed_at"]) for p in done] + [("joined", p, p["joined_at"]) for p in joined]
    events.sort(key=lambda e: e[2], reverse=True)
    events = events[:limit]
    uids = list({e[1]["user_id"] for e in events})
    users = {u["user_id"]: u for u in await db.users.find({"user_id": {"$in": uids}}, {"_id": 0}).to_list(len(uids) or 1)}
    chs = {c["id"]: c for c in await db.challenges.find(
        {"id": {"$in": list({e[1]["challenge_id"] for e in events})}, "status": {"$in": ["open", "proposed", "archived"]}},
        {"_id": 0}).to_list(200)}
    levels = await levels_for(uids) if uids else {}
    _, crew = await reigning_crew()
    out: list[ActivityItem] = []
    by_kind: dict = defaultdict(int)
    for kind, p, at in events:
        u, c = users.get(p["user_id"]), chs.get(p["challenge_id"])
        if not u or not c or not u.get("game_name"):
            continue
        by_kind[kind] += 1
        out.append(ActivityItem(kind=kind, game_name=u["game_name"], avatar=u.get("avatar", ""),
                                level=levels.get(p["user_id"], 1), champion=p["user_id"] in crew, challenge_id=c["id"], challenge_title_de=c["title_de"],
                                challenge_title_en=c["title_en"], challenge_type=c["type"], district=c.get("district"),
                                at=at))
    return out
