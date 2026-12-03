"""Step import from a phone health export (Apple Health export.zip/.xml, or a CSV with date + steps)."""

import csv
import io
import re
import zipfile
from collections import defaultdict
from datetime import datetime, timedelta
from typing import IO
from xml.etree.ElementTree import iterparse
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pymongo import UpdateOne
from starlette.concurrency import run_in_threadpool

from lib.dates import today_iso
from lib.db import db
from lib.members import current_member
from lib.progression import level_for
from lib.rewards import complete_participation
from models.core import Challenge, CreditedChallenge, Participation, StepImportResult

router = APIRouter()
TZ = "Europe/Berlin"
MAX_BYTES = 600 * 1024 * 1024
DAY_CAP = 100_000  # sanity cap per day
STEP_TYPE = "HKQuantityTypeIdentifierStepCount"


def _parse_xml(stream: IO[bytes]) -> dict[str, int]:
    # Apple records the same steps from several sources (iPhone + Watch): sum per source, keep the max per day.
    per: dict[tuple[str, str], float] = defaultdict(float)
    for _, el in iterparse(stream, events=("end",)):
        if el.tag == "Record" and el.get("type") == STEP_TYPE:
            day = (el.get("startDate") or "")[:10]
            try:
                per[(day, el.get("sourceName", ""))] += float(el.get("value", 0))
            except ValueError:
                pass
        el.clear()
    days: dict[str, int] = {}
    for (day, _), v in per.items():
        days[day] = max(days.get(day, 0), int(v))
    return days


def _day(value: str) -> str | None:
    value = value.strip()
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", value)
    if m:
        return m.group(0)
    m = re.match(r"(\d{1,2})[./](\d{1,2})[./](\d{4})", value)
    if m:
        return f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
    return None


def _parse_csv(raw: bytes) -> dict[str, int]:
    text = raw.decode("utf-8-sig", errors="ignore")
    try:
        dialect = csv.Sniffer().sniff(text[:4096], delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel
    rows = list(csv.reader(io.StringIO(text), dialect))
    if len(rows) < 2:
        return {}
    head = [h.strip().lower() for h in rows[0]]
    date_col = next((i for i, h in enumerate(head) if any(k in h for k in ("date", "datum", "day", "tag", "start", "time"))), None)
    step_col = next((i for i, h in enumerate(head) if any(k in h for k in ("step", "schritt"))), None)
    if step_col is None:
        step_col = next((i for i, h in enumerate(head) if any(k in h for k in ("count", "value", "anzahl"))), None)
    if date_col is None or step_col is None:
        raise HTTPException(status_code=400, detail="CSV needs a date column and a steps column")
    days: dict[str, int] = defaultdict(int)
    for r in rows[1:]:
        if len(r) <= max(date_col, step_col):
            continue
        day = _day(r[date_col])
        s = r[step_col].strip()
        s = re.sub(r"[.,]", "", s) if re.fullmatch(r"\d{1,3}([.,]\d{3})+", s) else s.replace(",", ".")
        try:
            n = float(s)
        except ValueError:
            continue
        if day:
            days[day] += int(n)
    return dict(days)


def parse_export(filename: str, f: IO[bytes]) -> dict[str, int]:
    name = filename.lower()
    if name.endswith(".zip"):
        try:
            z = zipfile.ZipFile(f)
        except zipfile.BadZipFile:
            raise HTTPException(status_code=400, detail="This zip file can't be read")
        with z:
            members = z.namelist()
            xml = next((m for m in members if m.lower().endswith("export.xml")), None) \
                or next((m for m in members if m.lower().endswith(".xml") and "cda" not in m.lower()), None)
            if xml:
                with z.open(xml) as s:
                    return _parse_xml(s)
            csvf = next((m for m in members if m.lower().endswith(".csv")), None)
            if csvf:
                return _parse_csv(z.read(csvf))
        raise HTTPException(status_code=400, detail="No step data found in the zip")
    if name.endswith(".xml"):
        return _parse_xml(f)
    if name.endswith(".csv") or name.endswith(".txt"):
        return _parse_csv(f.read())
    raise HTTPException(status_code=400, detail="Upload export.zip, export.xml or a .csv file")


@router.post("/steps/import", response_model=StepImportResult)
async def import_steps(file: UploadFile = File(...), member: dict = Depends(current_member)):
    if file.size is not None and file.size > MAX_BYTES:
        raise HTTPException(status_code=413, detail="File too large")
    try:
        days = await run_in_threadpool(parse_export, file.filename or "", file.file)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="This file couldn't be read as a step export")

    today = today_iso(TZ)
    oldest = (datetime.now(ZoneInfo(TZ)) - timedelta(days=400)).strftime("%Y-%m-%d")
    days = {d: min(n, DAY_CAP) for d, n in days.items() if oldest <= d <= today and n > 0}
    if not days:
        raise HTTPException(status_code=400, detail="No step data found in this file")
    uid = member["user_id"]
    await db.step_days.bulk_write([UpdateOne({"user_id": uid, "date": d}, {"$max": {"steps": n}}, upsert=True)
                                   for d, n in days.items()])

    before = await level_for(uid)
    credited: list[CreditedChallenge] = []
    parts = await db.participations.find({"user_id": uid, "completed": False}, {"_id": 0}).to_list(200)
    chs = {c["id"]: Challenge(**c) for c in await db.challenges.find(
        {"id": {"$in": [p["challenge_id"] for p in parts]}, "status": "open", "unit": "steps"}, {"_id": 0}).to_list(200)}
    for p in parts:
        ch = chs.get(p["challenge_id"])
        if not ch:
            continue
        part = Participation(**p)
        joined = part.joined_at.astimezone(ZoneInfo(TZ)).strftime("%Y-%m-%d")
        start, end = max(ch.start_date, joined), min(ch.end_date, today)
        agg = await db.step_days.aggregate([
            {"$match": {"user_id": uid, "date": {"$gte": start, "$lte": end}}},
            {"$group": {"_id": None, "s": {"$sum": "$steps"}}}]).to_list(1)
        window = agg[0]["s"] if agg else 0
        delta = window - part.imported_steps
        if delta <= 0:
            continue
        part.progress, part.imported_steps = round(part.progress + delta, 2), window
        await db.participations.update_one({"id": part.id}, {"$set": {"progress": part.progress, "imported_steps": window}})
        done = part.progress >= ch.goal
        if done:
            await complete_participation(member, ch, part)
        credited.append(CreditedChallenge(challenge_id=ch.id, title_de=ch.title_de, title_en=ch.title_en,
                                          added=int(delta), completed=done))
    after = await level_for(uid)
    ordered = sorted(days)
    return StepImportResult(days=len(days), total_steps=sum(days.values()), first_day=ordered[0], last_day=ordered[-1],
                            credited=credited, level_up=after if after > before else None)
