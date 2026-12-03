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
    print("seeded")


if __name__ == "__main__":
    asyncio.run(main())
