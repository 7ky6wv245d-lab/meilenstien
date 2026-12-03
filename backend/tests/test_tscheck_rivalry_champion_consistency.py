"""Criterion: champion perk agrees with the reigning crest.
routers.rivalry.reigning_crew() must return the same district as GET /api/rivalry's
reigning field (the most recent finished month with a winner), and /api/posts /
/api/activity must surface champion=true items for members of that crew."""

import sys

import httpx
import pytest

sys.path.insert(0, "/app/backend")

from routers.rivalry import reigning_crew  # noqa: E402

BACKEND_URL = "http://localhost:8001"
API_URL = f"{BACKEND_URL}/api"


@pytest.mark.asyncio
async def test_reigning_crew_matches_rivalry_endpoint_and_feeds_have_champions():
    async with httpx.AsyncClient(base_url=API_URL, timeout=30.0) as client:
        resp = await client.get("/rivalry")
        assert resp.status_code == 200, resp.text
        data = resp.json()
        reigning = data.get("reigning")
        assert reigning is not None, "expected a reigning champion district"

        district, members = await reigning_crew()
        assert district == reigning["district"], (
            f"reigning_crew() district {district!r} != /api/rivalry reigning {reigning['district']!r}"
        )
        assert isinstance(members, set)
        assert len(members) > 0, "expected a non-empty champion crew"

        posts_resp = await client.get("/posts", params={"limit": 50})
        assert posts_resp.status_code == 200, posts_resp.text
        posts = posts_resp.json()
        assert any(p.get("champion") is True for p in posts), "expected at least one champion=true post"

        activity_resp = await client.get("/activity")
        assert activity_resp.status_code == 200, activity_resp.text
        activity = activity_resp.json()
        assert any(a.get("champion") is True for a in activity), "expected at least one champion=true activity item"
