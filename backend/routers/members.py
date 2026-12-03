"""Me, my participations, public stats, and the admin Users page."""

from fastapi import APIRouter, Depends, HTTPException

from lib.db import db
from lib.progression import character
from routers.rivalry import reigning_crew
from lib.members import IN_ENV, RANK, ROLES, current_member, effective_role, require_role
from models.core import Me, MeUpdate, Participation, RoleIn, Stats, UserRow, UsersPage

router = APIRouter()


async def _me(member: dict) -> Me:
    district, crew = await reigning_crew()
    joined = await db.participations.count_documents({"user_id": member["user_id"]})
    done = await db.participations.count_documents({"user_id": member["user_id"], "completed": True})
    return Me(user_id=member["user_id"], role=member["role"], game_name=member["game_name"],
              avatar=member["avatar"], lang=member.get("lang", "de"), joined_count=joined, completed_count=done,
              character=await character(member["user_id"]),
              champion=district if member["user_id"] in crew else None)


@router.get("/me", response_model=Me)
async def get_me(member: dict = Depends(current_member)):
    return await _me(member)


@router.patch("/me", response_model=Me)
async def update_me(body: MeUpdate, member: dict = Depends(current_member)):
    if body.lang:
        await db.users.update_one({"user_id": member["user_id"]}, {"$set": {"lang": body.lang}})
        member["lang"] = body.lang
    return await _me(member)


@router.get("/me/participations", response_model=list[Participation])
async def my_participations(member: dict = Depends(current_member)):
    docs = await db.participations.find({"user_id": member["user_id"]}, {"_id": 0}).sort("joined_at", -1).to_list(500)
    return [Participation(**d) for d in docs]


@router.get("/stats", response_model=Stats)
async def stats():
    async def total(ctype: str) -> float:
        ids = [c["id"] for c in await db.challenges.find({"type": ctype}, {"id": 1}).to_list(1000)]
        agg = await db.participations.aggregate([
            {"$match": {"challenge_id": {"$in": ids}}},
            {"$group": {"_id": None, "s": {"$sum": "$progress"}}}]).to_list(1)
        return agg[0]["s"] if agg else 0

    cleanup_ids = [c["id"] for c in await db.challenges.find({"type": "cleanup"}, {"id": 1}).to_list(1000)]
    return Stats(
        members=await db.users.count_documents({}),
        km=round(await total("run"), 1),
        steps=int(await total("steps")),
        cleanups=await db.participations.count_documents({"challenge_id": {"$in": cleanup_ids}, "completed": True}),
        certificates=await db.certificates.count_documents({}),
        open_challenges=await db.challenges.count_documents({"status": "open"}),
    )


@router.get("/users", response_model=UsersPage)
async def list_users(admin: dict = Depends(require_role("admin"))):
    people = await db.users.find(IN_ENV, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return UsersPage(
        roles=[r for r in ROLES if RANK[r] <= RANK[admin["role"]]],
        users=[UserRow(user_id=p["user_id"], role=effective_role(p.get("role")), game_name=p.get("game_name", ""),
                       avatar=p.get("avatar", ""), created_at=p.get("created_at")) for p in people])


@router.patch("/users/{user_id}/role")
async def set_role(user_id: str, body: RoleIn, admin: dict = Depends(require_role("admin"))):
    if body.role not in ROLES or RANK[body.role] > RANK[admin["role"]]:
        raise HTTPException(status_code=403, detail="Not allowed")
    target = await db.users.find_one({"user_id": user_id, **IN_ENV}, {"_id": 0})
    if target is None:
        raise HTTPException(status_code=404, detail="Not found")
    if (effective_role(target.get("role")) == "admin" and body.role != "admin"
            and await db.users.count_documents({"role": "admin", **IN_ENV}) <= 1):
        raise HTTPException(status_code=409, detail="Keep at least one admin")
    await db.users.update_one({"user_id": user_id}, {"$set": {"role": body.role}})
    return {"user_id": user_id, "role": body.role}
