"""Idempotent demo seed: official Berlin challenges, a proposal, personas, wall posts, vouchers, promos.
Run: cd /app/backend && python seed.py"""

import asyncio
from datetime import date, datetime, timedelta, timezone

from lib.db import db, ensure_indexes
from lib.members import PORTRAITS
from models.core import Challenge, Promo, Voucher

T = date.today()


def d(days: int) -> str:
    return (T + timedelta(days=days)).isoformat()


U = "https://images.unsplash.com/"
CHALLENGES = [
    dict(type="run", title_de="Tempelhof Sonnenuntergang 10k", title_en="Tempelhof Sunset 10k",
         description_de="Zehn Kilometer über das alte Rollfeld, wenn der Himmel kupfern wird. Lauf in deinem Tempo, sammle die Kilometer über zwei Wochen.",
         description_en="Ten kilometres across the old airfield as the sky turns copper. Run at your pace, gather the kilometres over two weeks.",
         location="Tempelhofer Feld", start_date=d(-3), end_date=d(14), goal=10, unit="km", voucher_partner="Seedshirt.de",
         cover_image=U + "photo-1750089440020-58fcbd0f0d89?w=1200&q=80"),
    dict(type="cleanup", title_de="Spreeufer Clean-up Sprint", title_en="Spree Riverbank Clean-up Sprint",
         description_de="Zwei Stunden, ein Ufer, viele Hände. Handschuhe und Säcke bringen wir mit.",
         description_en="Two hours, one riverbank, many hands. We bring gloves and bags.",
         location="Spreeufer, Friedrichshain", start_date=d(0), end_date=d(7), goal=1, unit="rsvp", voucher_partner="Seedshirt.de",
         cover_image=U + "photo-1758599668949-5118d71838fd?w=1200&q=80"),
    dict(type="steps", title_de="100.000 Schritte Herbst-Challenge", title_en="100,000 Steps Autumn Challenge",
         description_de="Jeder Schritt ein Vers. Hunderttausend in drei Wochen, eingetragen von Hand.",
         description_en="Every step a verse. One hundred thousand in three weeks, logged by hand.",
         location="Überall in Berlin", start_date=d(-5), end_date=d(21), goal=100000, unit="steps", voucher_partner="Seedshirt.de",
         cover_image=U + "photo-1771011521821-e3d984f30522?w=1200&q=80"),
    dict(type="cleanup", title_de="Tiergarten Plogging Morgen", title_en="Tiergarten Plogging Morning",
         description_de="Joggen und Sammeln in einem Atemzug. Treffpunkt: Siegessäule, 8 Uhr.",
         description_en="Jogging and picking up in one breath. Meet at the Victory Column, 8 am.",
         location="Tiergarten", start_date=d(6), end_date=d(6), goal=1, unit="rsvp",
         cover_image=U + "photo-1758599668299-beebedfabf7b?w=1200&q=80"),
    dict(type="run", title_de="Mauerweg Etappe I", title_en="Berlin Wall Trail Stage I",
         description_de="Die erste Etappe des Mauerwegs: 25 Kilometer Geschichte unter den Füßen.",
         description_en="The first stage of the Wall Trail: 25 kilometres of history underfoot.",
         location="Berliner Mauerweg", start_date=d(-1), end_date=d(30), goal=25, unit="km",
         cover_image=U + "photo-1787154608178-8b12471b8567?w=1200&q=80"),
    dict(type="steps", title_de="Grunewald Gehmeditation", title_en="Grunewald Walking Meditation",
         description_de="30.000 langsame Schritte unter Kiefern. Kein Wettlauf, nur Aufmerksamkeit.",
         description_en="30,000 slow steps beneath the pines. No race, just attention.",
         location="Grunewald", start_date=d(-2), end_date=d(12), goal=30000, unit="steps",
         cover_image=U + "photo-1758599668178-d9716bbda9d5?w=1200&q=80"),
]

PERSONAS = [
    ("seed_1", "Wanderer der Spree", 0), ("seed_2", "Hüterin des Tiergartens", 1), ("seed_3", "Falke von Kreuzberg", 2),
    ("seed_4", "Alchemist von Moabit", 3), ("seed_5", "Kurier vom Tempelhof", 4), ("seed_6", "Gärtnerin von Treptow", 5),
    ("seed_7", "Fährmann der Havel", 6), ("seed_8", "Barde von Neukölln", 7),
]

POSTS = [
    ("seed_6", "photo", "Zwölf Säcke am Spreeufer. Die Enten haben applaudiert, glaube ich.", U + "photo-1758599668949-5118d71838fd?w=1200&q=80", 7),
    ("seed_3", "milestone", "10 km über das Tempelhofer Feld — die Sonne ging mit mir unter. Urkunde Nr. 1 ist meine.", U + "photo-1750089440020-58fcbd0f0d89?w=1200&q=80", 12),
    ("seed_2", "idea", "Idee: Ein Mondschein-Plogging im Treptower Park, einmal im Monat bei Vollmond?", None, 5),
    ("seed_4", "progress", "54.200 von 100.000 Schritten. Die zweite Hälfte schreibt sich leichter.", None, 4),
    ("seed_8", "photo", "Grunewald, 7 Uhr. Nichts gefunden außer Ruhe. Und zwei Kronkorken.", U + "photo-1758599668178-d9716bbda9d5?w=1200&q=80", 9),
    ("seed_1", "thought", "Bewegung ist das ehrlichste Gedicht, das wir schreiben können. Danke an alle von gestern.", None, 6),
]


async def main():
    await ensure_indexes()
    now = datetime.now(timezone.utc)
    for i, (uid, name, idx) in enumerate(PERSONAS):
        await db.users.update_one({"user_id": uid}, {"$setOnInsert": {
            "user_id": uid, "role": "member", "env": "preview", "game_name": name, "avatar": PORTRAITS[idx],
            "lang": "de", "created_at": now - timedelta(days=30 - i)}}, upsert=True)

    ids = []
    for c in CHALLENGES:
        existing = await db.challenges.find_one({"title_de": c["title_de"]}, {"id": 1})
        if existing:
            ids.append(existing["id"])
            continue
        ch = Challenge(**c)
        await db.challenges.insert_one(ch.model_dump())
        ids.append(ch.id)

    # a few seeded participants so rooms feel alive
    for ci, cid in enumerate(ids):
        for uid, _, _ in PERSONAS[ci % 3: ci % 3 + 4]:
            if not await db.participations.find_one({"challenge_id": cid, "user_id": uid}):
                ch = CHALLENGES[ci]
                progress = 0 if ch["unit"] == "rsvp" else round(ch["goal"] * (0.2 + 0.15 * (len(uid) % 4)), 1)
                await db.participations.insert_one({"id": f"{cid}-{uid}", "challenge_id": cid, "user_id": uid,
                                                    "progress": progress, "completed": False, "joined_at": now,
                                                    "completed_at": None, "certificate_id": None})
        n = await db.participations.count_documents({"challenge_id": cid})
        await db.challenges.update_one({"id": cid}, {"$set": {"participant_count": n}})

    if not await db.challenges.find_one({"status": "proposed"}):
        prop = Challenge(type="cleanup", title_de="Mondschein-Plogging Treptower Park", title_en="Moonlight Plogging Treptower Park",
                         description_de="Bei Vollmond laufen und sammeln, danach Tee am Ufer.",
                         description_en="Run and collect under the full moon, then tea by the water.",
                         location="Treptower Park", start_date=d(18), end_date=d(18), goal=1, unit="rsvp",
                         status="proposed", official=False, proposed_by="Hüterin des Tiergartens")
        await db.challenges.insert_one(prop.model_dump())
        for uid, _, _ in PERSONAS[:7]:
            await db.participations.insert_one({"id": f"{prop.id}-{uid}", "challenge_id": prop.id, "user_id": uid,
                                                "progress": 0, "completed": False, "joined_at": now,
                                                "completed_at": None, "certificate_id": None})
        await db.challenges.update_one({"id": prop.id}, {"$set": {"participant_count": 7}})

    if await db.posts.count_documents({"seed": True}) == 0:
        for i, (uid, kind, text, img, kudos) in enumerate(POSTS):
            name, idx = next((n, x) for u, n, x in PERSONAS if u == uid)
            await db.posts.insert_one({
                "id": f"seed-post-{i}", "seed": True, "user_id": uid, "game_name": name, "avatar": PORTRAITS[idx],
                "kind": kind, "text": text, "image_url": img, "kudos": [p[0] for p in PERSONAS[:kudos]],
                "flags": [], "comments": [], "hidden": False, "created_at": now - timedelta(hours=3 * i + 1)})

    if await db.vouchers.count_documents({}) == 0:
        codes = [f"SEEDSHIRT-BERLIN-{n:02d}" for n in range(1, 21)]
        await db.vouchers.insert_many([Voucher(code=c, partner="Seedshirt.de", discount_label="20 %", batch="seed").model_dump()
                                       for c in codes])

    if await db.promos.count_documents({}) == 0:
        await db.promos.insert_many([
            Promo(code="MEILENSTEIN-BIO-15", partner="Bio Company", description="15 % auf den Einkauf nach dem Lauf.",
                  shared_by="Gärtnerin von Treptow", avatar=PORTRAITS[5], user_id="seed_6").model_dump(),
            Promo(code="RADBAHN10", partner="Radbahn Café", description="10 % auf Kaffee für Plogger:innen.",
                  shared_by="Barde von Neukölln", avatar=PORTRAITS[7], user_id="seed_8").model_dump(),
        ])
    await seed_geo_and_history(now)
    print("seeded")


# Pins for the live challenges (district is computed from the pin).
PINS = {
    "Tempelhof Sonnenuntergang 10k": (52.4730, 13.4030), "Spreeufer Clean-up Sprint": (52.5025, 13.4430),
    "100.000 Schritte Herbst-Challenge": (52.5200, 13.4050), "Tiergarten Plogging Morgen": (52.5145, 13.3501),
    "Mauerweg Etappe I": (52.5350, 13.3900), "Grunewald Gehmeditation": (52.4700, 13.2500),
    "Mondschein-Plogging Treptower Park": (52.4880, 13.4700),
}
# Finished chapters across the city so the impact map, ticker and character levels feel alive.
HISTORY = [
    ("run", "Müggelsee Runde", "Müggelsee Loop", 12, (52.4370, 13.6450), 5),
    ("cleanup", "Mauerpark Clean-up", "Mauerpark Clean-up", 1, (52.5430, 13.4020), 6),
    ("cleanup", "Volkspark Friedrichshain Sammeltag", "Volkspark Friedrichshain Pick-up Day", 1, (52.5280, 13.4350), 4),
    ("run", "Zitadelle Spandau Lauf", "Spandau Citadel Run", 8, (52.5410, 13.2120), 3),
    ("steps", "Lichtenberger Schrittwoche", "Lichtenberg Step Week", 40000, (52.5150, 13.4990), 4),
    ("cleanup", "Landwehrkanal Clean-up", "Landwehr Canal Clean-up", 1, (52.4960, 13.4150), 5),
    ("run", "Schlosspark Charlottenburg 5k", "Charlottenburg Palace Park 5k", 5, (52.5250, 13.2950), 3),
    ("steps", "Wedding Kiezspaziergang", "Wedding Neighbourhood Walk", 25000, (52.5500, 13.3600), 3),
]
# Earlier months, so the rivalry has a reigning champion and a hall of champions: (…, days_ago)
PAST = [
    ("cleanup", "Herbstlaub Clean-up Neukölln", "Autumn Leaves Clean-up Neukölln", 1, (52.4810, 13.4350), 3, 10),
    ("steps", "Schlachtensee Schrittrunde", "Schlachtensee Step Round", 20000, (52.4400, 13.2150), 3, 12),
    ("run", "Pankower Parklauf", "Pankow Park Run", 6, (52.5700, 13.4100), 5, 40),
    ("cleanup", "Rummelsburger Bucht Clean-up", "Rummelsburg Bay Clean-up", 1, (52.4960, 13.4900), 3, 42),
]


async def seed_geo_and_history(now: datetime):
    from lib.geo import district_at
    from models.core import Certificate
    for t, (lat, lng) in PINS.items():
        await db.challenges.update_one({"title_de": t, "lat": None}, {"$set": {"lat": lat, "lng": lng, "district": district_at(lat, lng)}})
        await db.challenges.update_one({"title_de": t, "lat": {"$exists": False}}, {"$set": {"lat": lat, "lng": lng, "district": district_at(lat, lng)}})
    for hi, (ctype, tde, ten, goal, (lat, lng), n, *ago) in enumerate([(*h, 0) for h in HISTORY] + PAST):
        days_ago = ago[0] if ago else 0
        if await db.challenges.find_one({"title_de": tde}):
            continue
        unit = {"run": "km", "steps": "steps", "cleanup": "rsvp"}[ctype]
        ch = Challenge(type=ctype, title_de=tde, title_en=ten, location=tde, start_date=d(-days_ago - 7), end_date=d(-days_ago),
                       goal=goal, unit=unit, status="archived", district=district_at(lat, lng), lat=lat, lng=lng, participant_count=n)
        await db.challenges.insert_one(ch.model_dump())
        for k, (uid, name, idx) in enumerate(PERSONAS[hi % 4: hi % 4 + n]):
            done_at = now - timedelta(days=days_ago, hours=(2 * k + 1) if days_ago else 5 * hi + k * 2 + 1)
            seq = await db.counters.find_one_and_update({"_id": "certificate"}, {"$inc": {"n": 1}}, upsert=True, return_document=True)
            cert = Certificate(serial=f"MS-{now.year}-{seq['n']:05d}", user_id=uid, game_name=name, avatar=PORTRAITS[idx],
                               challenge_id=ch.id, challenge_title_de=tde, challenge_title_en=ten, challenge_type=ctype,
                               goal=goal, unit=unit, location=tde, issued_at=done_at)
            await db.certificates.insert_one({**cert.model_dump(), "seed": True})
            await db.participations.insert_one({"id": f"{ch.id}-{uid}", "challenge_id": ch.id, "user_id": uid, "progress": goal,
                                                "completed": True, "joined_at": done_at - timedelta(days=3), "completed_at": done_at,
                                                "certificate_id": cert.id, "imported_steps": 0})


if __name__ == "__main__":
    asyncio.run(main())
