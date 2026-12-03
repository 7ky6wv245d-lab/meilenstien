"""Criterion: concurrent completion of the same participation mints only one certificate
and at most one voucher. Exercises lib.rewards.complete_participation directly with
asyncio.gather on a TEST_ fixture challenge + participation, then cleans up."""

import asyncio
import sys
import uuid
from datetime import datetime, timezone

import pytest

sys.path.insert(0, "/app/backend")

from lib.db import db  # noqa: E402
from lib.rewards import complete_participation  # noqa: E402
from models.core import Challenge, Participation  # noqa: E402


@pytest.mark.asyncio
async def test_concurrent_completion_mints_single_certificate():
    suffix = uuid.uuid4().hex[:8]
    user_id = f"tscheck-user-{suffix}"
    challenge = Challenge(
        type="run",
        title_de=f"TEST_ Konkurrenz Challenge {suffix}",
        title_en=f"TEST_ Concurrency Challenge {suffix}",
        start_date="2026-01-01",
        end_date="2026-01-31",
        goal=5,
        unit="km",
        status="open",
        voucher_partner=None,
    )
    member = {
        "user_id": user_id,
        "game_name": f"TEST_Runner_{suffix}",
        "avatar": "fox",
    }
    part = Participation(challenge_id=challenge.id, user_id=user_id, progress=5)

    await db.challenges.insert_one(challenge.model_dump())
    await db.participations.insert_one(part.model_dump())

    try:
        results = await asyncio.gather(
            *[complete_participation(member, challenge, part) for _ in range(5)]
        )

        certs = await db.certificates.find(
            {"user_id": user_id, "challenge_id": challenge.id}, {"_id": 0}
        ).to_list(10)
        assert len(certs) == 1, f"expected exactly 1 certificate, got {len(certs)}"

        vouchers = await db.vouchers.find(
            {"assigned_to": user_id, "challenge_id": challenge.id}, {"_id": 0}
        ).to_list(10)
        assert len(vouchers) <= 1, f"expected at most 1 voucher, got {len(vouchers)}"

        fresh_part = await db.participations.find_one({"id": part.id}, {"_id": 0})
        assert fresh_part["completed"] is True
        assert fresh_part["certificate_id"] == certs[0]["id"]

        # All 5 concurrent results should reference the same certificate id
        cert_ids = {r.certificate.id for r in results if r.certificate}
        assert cert_ids == {certs[0]["id"]}
    finally:
        await db.certificates.delete_many({"user_id": user_id, "challenge_id": challenge.id})
        await db.participations.delete_many({"id": part.id})
        await db.challenges.delete_one({"id": challenge.id})
        await db.vouchers.delete_many({"assigned_to": user_id, "challenge_id": challenge.id})
