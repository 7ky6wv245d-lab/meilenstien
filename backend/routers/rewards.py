"""Certificates (with on-the-fly PDF), vouchers, community-shared promo codes."""

import io

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas

from lib.db import db
from lib.members import current_member
from models.core import Certificate, Promo, PromoIn, Voucher

router = APIRouter()


@router.get("/certificates", response_model=list[Certificate])
async def my_certificates(member: dict = Depends(current_member)):
    docs = await db.certificates.find({"user_id": member["user_id"]}, {"_id": 0}).sort("issued_at", -1).to_list(500)
    return [Certificate(**d) for d in docs]


async def _cert(cert_id: str) -> Certificate:
    doc = await db.certificates.find_one({"id": cert_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Certificate not found")
    return Certificate(**doc)


@router.get("/certificates/{cert_id}", response_model=Certificate)
async def get_certificate(cert_id: str):
    return await _cert(cert_id)


def _fmt_goal(c: Certificate) -> str:
    if c.unit == "steps":
        return f"{int(c.goal):,} Schritte · steps".replace(",", ".")
    if c.unit == "km":
        return f"{c.goal:g} km"
    return "Clean-up · Gemeinsam für Berlin"


@router.get("/certificates/{cert_id}/pdf")
async def certificate_pdf(cert_id: str):
    c = await _cert(cert_id)
    buf = io.BytesIO()
    w, h = landscape(A4)
    pdf = canvas.Canvas(buf, pagesize=(w, h))
    pdf.setTitle(f"Meilenstein Urkunde {c.serial}")
    forest, slate, copper, cream = HexColor("#1b4332"), HexColor("#0e1111"), HexColor("#d4a373"), HexColor("#f3f4f1")
    pdf.setFillColor(slate)
    pdf.rect(0, 0, w, h, stroke=0, fill=1)
    pdf.setStrokeColor(copper)
    pdf.setLineWidth(2)
    pdf.rect(28, 28, w - 56, h - 56)
    pdf.setLineWidth(0.6)
    pdf.rect(38, 38, w - 76, h - 76)
    # engraved concentric rings — the seal
    pdf.setFillColor(forest)
    pdf.circle(w - 150, 140, 62, stroke=0, fill=1)
    for r in (62, 54, 48):
        pdf.circle(w - 150, 140, r, stroke=1, fill=0)
    pdf.setFillColor(copper)
    pdf.setFont("Times-Bold", 11)
    pdf.drawCentredString(w - 150, 144, "MEILENSTEIN")
    pdf.setFont("Times-Italic", 9)
    pdf.drawCentredString(w - 150, 130, "Berlin")
    # contour lines — a little topography of the city
    pdf.setStrokeColor(HexColor("#28332c"))
    for i in range(7):
        pdf.bezier(60, 120 + i * 14, 220, 170 + i * 10, 360, 70 + i * 16, 520, 130 + i * 12)

    pdf.setFillColor(copper)
    pdf.setFont("Helvetica", 10)
    pdf.drawCentredString(w / 2, h - 90, "URKUNDE  ·  CERTIFICATE OF MILESTONE")
    pdf.setFillColor(cream)
    pdf.setFont("Times-Italic", 16)
    pdf.drawCentredString(w / 2, h - 140, "Hiermit wird bezeugt, dass  ·  This certifies that")
    pdf.setFont("Times-Bold", 40)
    pdf.drawCentredString(w / 2, h - 200, c.game_name)
    pdf.setFont("Times-Italic", 16)
    pdf.drawCentredString(w / 2, h - 245, "in Bewegung und Fürsorge vollendet hat  ·  has completed in motion and care")
    pdf.setFillColor(copper)
    pdf.setFont("Times-Bold", 26)
    pdf.drawCentredString(w / 2, h - 295, c.challenge_title_de)
    if c.challenge_title_en != c.challenge_title_de:
        pdf.setFont("Times-Italic", 15)
        pdf.drawCentredString(w / 2, h - 320, c.challenge_title_en)
    pdf.setFillColor(cream)
    pdf.setFont("Helvetica", 11)
    pdf.drawCentredString(w / 2, h - 350, f"{_fmt_goal(c)}  ·  {c.location}")
    pdf.setFont("Helvetica", 9)
    pdf.setFillColor(HexColor("#a3b18a"))
    pdf.drawString(60, 60, f"Nr. {c.serial}")
    pdf.drawString(60, 74, c.issued_at.strftime("%d.%m.%Y"))
    pdf.drawString(220, 60, "meilenstein · Bewegung & Fürsorge als Kunstform")
    pdf.showPage()
    pdf.save()
    return Response(content=buf.getvalue(), media_type="application/pdf",
                    headers={"Content-Disposition": f'inline; filename="meilenstein-{c.serial}.pdf"'})


@router.get("/vouchers/mine", response_model=list[Voucher])
async def my_vouchers(member: dict = Depends(current_member)):
    docs = await db.vouchers.find({"assigned_to": member["user_id"]}, {"_id": 0}).sort("assigned_at", -1).to_list(200)
    return [Voucher(**d) for d in docs]


@router.post("/vouchers/{voucher_id}/redeem", response_model=Voucher)
async def redeem(voucher_id: str, member: dict = Depends(current_member)):
    doc = await db.vouchers.find_one({"id": voucher_id, "assigned_to": member["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    await db.vouchers.update_one({"id": voucher_id}, {"$set": {"redeemed": True}})
    return Voucher(**{**doc, "redeemed": True})


@router.get("/promos", response_model=list[Promo])
async def list_promos():
    docs = await db.promos.find({"hidden": False}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return [Promo(**d) for d in docs]


@router.post("/promos", response_model=Promo)
async def share_promo(body: PromoIn, member: dict = Depends(current_member)):
    promo = Promo(code=body.code.strip().upper(), partner=body.partner.strip(), description=body.description.strip(),
                  shared_by=member["game_name"], avatar=member["avatar"], user_id=member["user_id"])
    await db.promos.insert_one(promo.model_dump())
    return promo
