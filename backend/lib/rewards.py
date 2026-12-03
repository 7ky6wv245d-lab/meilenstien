"""Completion: certificate minting + single-use voucher assignment."""

from datetime import datetime, timezone

from pymongo import ReturnDocument

from lib.db import db
from lib.progression import level_for
from models.core import Certificate, Challenge, CompletionResult, Participation, Voucher


async def complete_participation(member: dict, challenge: Challenge, part: Participation) -> CompletionResult:
    if part.completed:
        cert = await db.certificates.find_one({"id": part.certificate_id}, {"_id": 0}) if part.certificate_id else None
        voucher = await db.vouchers.find_one({"assigned_to": member["user_id"], "challenge_id": challenge.id}, {"_id": 0})
        return CompletionResult(participation=part, certificate=Certificate(**cert) if cert else None,
                                voucher=Voucher(**voucher) if voucher else None)

    before = await level_for(member["user_id"])
    now = datetime.now(timezone.utc)
    progress = max(part.progress, challenge.goal)
    # Atomic claim: only the request that flips completed False→True mints the certificate and voucher.
    claimed = await db.participations.find_one_and_update(
        {"id": part.id, "completed": False},
        {"$set": {"completed": True, "completed_at": now, "progress": progress}}, projection={"_id": 0})
    if not claimed:
        fresh = await db.participations.find_one({"id": part.id}, {"_id": 0})
        return await complete_participation(member, challenge, Participation(**fresh)) if fresh and fresh.get("completed") \
            else CompletionResult(participation=part)
    seq = await db.counters.find_one_and_update({"_id": "certificate"}, {"$inc": {"n": 1}}, upsert=True,
                                                return_document=ReturnDocument.AFTER)
    cert = Certificate(
        serial=f"MS-{now.year}-{seq['n']:05d}", user_id=member["user_id"], game_name=member["game_name"],
        avatar=member["avatar"], challenge_id=challenge.id, challenge_title_de=challenge.title_de,
        challenge_title_en=challenge.title_en, challenge_type=challenge.type, goal=challenge.goal,
        unit=challenge.unit, location=challenge.location,
    )
    await db.certificates.insert_one(cert.model_dump())
    part.completed, part.completed_at, part.certificate_id, part.progress = True, now, cert.id, progress
    await db.participations.update_one({"id": part.id}, {"$set": {"certificate_id": cert.id}})

    voucher = None
    if challenge.voucher_partner:
        doc = await db.vouchers.find_one_and_update(
            {"partner": challenge.voucher_partner, "assigned_to": None},
            {"$set": {"assigned_to": member["user_id"], "assigned_at": now, "challenge_id": challenge.id}},
            projection={"_id": 0}, return_document=ReturnDocument.AFTER, sort=[("created_at", 1)])
        voucher = Voucher(**doc) if doc else None
    after = await level_for(member["user_id"])
    return CompletionResult(participation=part, certificate=cert, voucher=voucher,
                            level_up=after if after > before else None)
