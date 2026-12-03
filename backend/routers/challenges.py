"""Challenges, proposals (waitlist auto-approve at 10), join/withdraw, progress logging."""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from lib.dates import today_iso
from lib.db import db
from lib.geo import resolve
from lib.progression import levels_for
from routers.rivalry import reigning_crew
from lib.members import current_member, optional_member
from lib.rewards import complete_participation
from models.core import (Challenge, ChallengeDetail, CompletionResult, Participant, Participation,
                         ProgressIn, ProposalIn)

router = APIRouter()
APPROVAL_THRESHOLD = 10
UNIT = {"run": "km", "steps": "steps", "cleanup": "rsvp"}


async def _get(challenge_id: str) -> Challenge:
    doc = await db.challenges.find_one({"id": challenge_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Challenge not found")
    return Challenge(**doc)


async def _recount(challenge: Challenge) -> int:
    n = await db.participations.count_documents({"challenge_id": challenge.id})
    update: dict = {"participant_count": n}
    if challenge.status == "proposed" and n >= APPROVAL_THRESHOLD:
        update["status"] = "open"
    await db.challenges.update_one({"id": challenge.id}, {"$set": update})
    return n


@router.get("/challenges", response_model=list[Challenge])
async def list_challenges(type: Optional[str] = None):
    q: dict = {"status": "open"}
    if type in UNIT:
        q["type"] = type
    docs = await db.challenges.find(q, {"_id": 0}).sort("start_date", 1).to_list(200)
    return [Challenge(**d) for d in docs]


@router.get("/proposals", response_model=list[Challenge])
async def list_proposals():
    docs = await db.challenges.find({"status": "proposed"}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [Challenge(**d) for d in docs]


@router.post("/proposals", response_model=Challenge)
async def propose(body: ProposalIn, member: dict = Depends(current_member)):
    if body.end_date < body.start_date:
        raise HTTPException(status_code=400, detail="End date before start date")
    district, lat, lng = resolve(body.district, body.lat, body.lng)
    ch = Challenge(
        district=district, lat=lat, lng=lng,
        type=body.type, title_de=body.title, title_en=body.title, description_de=body.description,
        description_en=body.description, location=body.location, start_date=body.start_date,
        end_date=body.end_date, goal=1 if body.type == "cleanup" else body.goal, unit=UNIT[body.type],
        status="proposed", official=False, proposed_by=member["game_name"], participant_count=1,
    )
    await db.challenges.insert_one(ch.model_dump())
    await db.participations.insert_one(Participation(challenge_id=ch.id, user_id=member["user_id"]).model_dump())
    return ch


@router.get("/challenges/{challenge_id}", response_model=ChallengeDetail)
async def challenge_detail(challenge_id: str, member: Optional[dict] = Depends(optional_member)):
    ch = await _get(challenge_id)
    parts = await db.participations.find({"challenge_id": ch.id}, {"_id": 0}).sort("joined_at", 1).to_list(500)
    users = {u["user_id"]: u for u in await db.users.find(
        {"user_id": {"$in": [p["user_id"] for p in parts]}}, {"_id": 0, "user_id": 1, "game_name": 1, "avatar": 1}
    ).to_list(500)}
    levels = await levels_for([p["user_id"] for p in parts]) if parts else {}
    _, crew = await reigning_crew()
    participants = [Participant(game_name=users.get(p["user_id"], {}).get("game_name", "—"),
                                avatar=users.get(p["user_id"], {}).get("avatar", ""),
                                progress=p.get("progress", 0), completed=p.get("completed", False),
                                level=levels.get(p["user_id"], 1), champion=p["user_id"] in crew) for p in parts]
    me = next((Participation(**p) for p in parts if member and p["user_id"] == member["user_id"]), None)
    return ChallengeDetail(challenge=ch, participants=participants, me=me)


@router.post("/challenges/{challenge_id}/join", response_model=Participation)
async def join(challenge_id: str, member: dict = Depends(current_member)):
    ch = await _get(challenge_id)
    if ch.status not in ("open", "proposed"):
        raise HTTPException(status_code=400, detail="Challenge is closed")
    if ch.status == "open" and ch.end_date < today_iso("Europe/Berlin"):
        raise HTTPException(status_code=400, detail="Challenge has ended")
    existing = await db.participations.find_one({"challenge_id": ch.id, "user_id": member["user_id"]}, {"_id": 0})
    if existing:
        return Participation(**existing)
    part = Participation(challenge_id=ch.id, user_id=member["user_id"])
    await db.participations.insert_one(part.model_dump())
    await _recount(ch)
    return part


@router.post("/challenges/{challenge_id}/withdraw")
async def withdraw(challenge_id: str, member: dict = Depends(current_member)):
    ch = await _get(challenge_id)
    res = await db.participations.delete_one({"challenge_id": ch.id, "user_id": member["user_id"], "completed": False})
    if res.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not joined or already completed")
    await _recount(ch)
    return {"ok": True}


async def _my_part(ch: Challenge, member: dict) -> Participation:
    if ch.status != "open":
        raise HTTPException(status_code=400, detail="Challenge is not open yet")
    doc = await db.participations.find_one({"challenge_id": ch.id, "user_id": member["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=400, detail="Join the challenge first")
    return Participation(**doc)


@router.post("/challenges/{challenge_id}/progress", response_model=CompletionResult)
async def log_progress(challenge_id: str, body: ProgressIn, member: dict = Depends(current_member)):
    ch = await _get(challenge_id)
    if ch.unit == "rsvp":
        raise HTTPException(status_code=400, detail="This challenge is completed by check-in")
    part = await _my_part(ch, member)
    if part.completed:
        return await complete_participation(member, ch, part)
    part.progress = round(part.progress + body.amount, 2)
    await db.participations.update_one({"id": part.id}, {"$set": {"progress": part.progress}})
    await db.progress_logs.insert_one({"user_id": member["user_id"], "challenge_id": ch.id, "amount": body.amount,
                                       "date": today_iso("Europe/Berlin"), "created_at": datetime.now(timezone.utc)})
    if part.progress >= ch.goal:
        return await complete_participation(member, ch, part)
    return CompletionResult(participation=part)


@router.post("/challenges/{challenge_id}/complete", response_model=CompletionResult)
async def check_in(challenge_id: str, member: dict = Depends(current_member)):
    ch = await _get(challenge_id)
    if ch.unit != "rsvp":
        raise HTTPException(status_code=400, detail="Log your progress to complete this challenge")
    if ch.start_date > today_iso("Europe/Berlin"):
        raise HTTPException(status_code=400, detail="This event has not started yet")
    part = await _my_part(ch, member)
    return await complete_participation(member, ch, part)
