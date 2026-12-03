"""Admin guild: challenge CRUD, proposal approval, voucher minting, moderation."""

import secrets

from fastapi import APIRouter, Depends, HTTPException

from lib.db import db
from lib.geo import resolve
from lib.members import require_role
from models.core import AdminOverview, Challenge, ChallengeIn, Post, Promo, Voucher, VoucherMintIn
from routers.community import to_post

router = APIRouter(prefix="/admin")
admin_only = require_role("admin")
UNIT = {"run": "km", "steps": "steps", "cleanup": "rsvp"}


@router.get("/overview", response_model=AdminOverview)
async def overview(_: dict = Depends(admin_only)):
    return AdminOverview(
        pending_proposals=await db.challenges.count_documents({"status": "proposed"}),
        vouchers_available=await db.vouchers.count_documents({"assigned_to": None}),
        vouchers_assigned=await db.vouchers.count_documents({"assigned_to": {"$ne": None}}),
        flagged_posts=await db.posts.count_documents({"$or": [{"flags.0": {"$exists": True}}, {"hidden": True}]}),
        members=await db.users.count_documents({}),
    )


@router.get("/challenges", response_model=list[Challenge])
async def all_challenges(_: dict = Depends(admin_only)):
    docs = await db.challenges.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [Challenge(**d) for d in docs]


@router.post("/challenges", response_model=Challenge)
async def create_challenge(body: ChallengeIn, _: dict = Depends(admin_only)):
    if body.end_date < body.start_date:
        raise HTTPException(status_code=400, detail="End date before start date")
    data = body.model_dump()
    data["district"], data["lat"], data["lng"] = resolve(body.district, body.lat, body.lng)
    if body.type == "cleanup":
        data["goal"] = 1
    ch = Challenge(**data, unit=UNIT[body.type], official=True)
    await db.challenges.insert_one(ch.model_dump())
    return ch


@router.put("/challenges/{challenge_id}", response_model=Challenge)
async def update_challenge(challenge_id: str, body: ChallengeIn, _: dict = Depends(admin_only)):
    doc = await db.challenges.find_one({"id": challenge_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    data = body.model_dump()
    if "status" not in body.model_fields_set:
        data.pop("status")  # never silently reopen an archived challenge
    data["district"], data["lat"], data["lng"] = resolve(body.district, body.lat, body.lng)
    data["unit"] = UNIT[body.type]
    if body.type == "cleanup":
        data["goal"] = 1
    await db.challenges.update_one({"id": challenge_id}, {"$set": data})
    return Challenge(**{**doc, **data})


@router.post("/challenges/{challenge_id}/status", response_model=Challenge)
async def set_status(challenge_id: str, status: str, _: dict = Depends(admin_only)):
    if status not in ("open", "proposed", "rejected", "archived"):
        raise HTTPException(status_code=400, detail="Bad status")
    doc = await db.challenges.find_one({"id": challenge_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    await db.challenges.update_one({"id": challenge_id}, {"$set": {"status": status}})
    return Challenge(**{**doc, "status": status})


@router.get("/vouchers", response_model=list[Voucher])
async def list_vouchers(_: dict = Depends(admin_only)):
    docs = await db.vouchers.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Voucher(**d) for d in docs]


@router.post("/vouchers/mint", response_model=list[Voucher])
async def mint(body: VoucherMintIn, _: dict = Depends(admin_only)):
    codes = [c.strip().upper() for c in body.codes if c.strip()]
    prefix = body.prefix.strip().upper() or body.partner.split(".")[0].upper()
    codes += [f"{prefix}-{secrets.token_hex(3).upper()}" for _ in range(body.count)]
    if not codes:
        raise HTTPException(status_code=400, detail="No codes to mint")
    existing = {d["code"] for d in await db.vouchers.find({"code": {"$in": codes}}, {"code": 1}).to_list(1000)}
    batch = secrets.token_hex(3)
    fresh = [Voucher(code=c, partner=body.partner.strip(), discount_label=body.discount_label, batch=batch)
             for c in dict.fromkeys(codes) if c not in existing]
    if fresh:
        await db.vouchers.insert_many([v.model_dump() for v in fresh])
    return fresh


@router.get("/posts", response_model=list[Post])
async def moderation_queue(admin: dict = Depends(admin_only)):
    docs = await db.posts.find({"$or": [{"flags.0": {"$exists": True}}, {"hidden": True}]}, {"_id": 0}) \
        .sort("created_at", -1).to_list(200)
    return [to_post(d, admin) for d in docs]


@router.post("/posts/{post_id}/hide", response_model=Post)
async def hide_post(post_id: str, hidden: bool = True, admin: dict = Depends(admin_only)):
    update = {"hidden": hidden} if hidden else {"hidden": False, "flags": []}
    res = await db.posts.update_one({"id": post_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return to_post(await db.posts.find_one({"id": post_id}, {"_id": 0}), admin)


@router.post("/promos/{promo_id}/hide", response_model=Promo)
async def hide_promo(promo_id: str, _: dict = Depends(admin_only)):
    doc = await db.promos.find_one_and_update({"id": promo_id}, {"$set": {"hidden": True}}, projection={"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return Promo(**{**doc, "hidden": True})
