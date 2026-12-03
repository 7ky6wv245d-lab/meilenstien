"""Community wall: posts with photos (object storage), kudos, comments, flags."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool

from lib.db import db
from lib.members import current_member, optional_member
from lib.storage import APP_NAME, get_object, put_object
from models.core import Comment, CommentIn, Post

from routers.rivalry import reigning_crew  # noqa: E402

router = APIRouter()
KINDS = {"thought", "progress", "idea", "milestone", "photo"}
MAX_BYTES = 8 * 1024 * 1024


def to_post(d: dict, viewer: Optional[dict], crew: frozenset | set = frozenset()) -> Post:
    uid = viewer["user_id"] if viewer else None
    image = d.get("image_url") or (f"/api/files/{d['image_path']}" if d.get("image_path") else None)
    return Post(
        id=d["id"], kind=d["kind"], text=d.get("text", ""), game_name=d["game_name"], avatar=d["avatar"],
        image_url=image, challenge_id=d.get("challenge_id"), challenge_title=d.get("challenge_title"),
        certificate_id=d.get("certificate_id"), kudos_count=len(d.get("kudos", [])),
        kudoed=bool(uid and uid in d.get("kudos", [])), mine=bool(uid and uid == d["user_id"]),
        flag_count=len(d.get("flags", [])), hidden=d.get("hidden", False),
        comments=[Comment(**c) for c in d.get("comments", [])], created_at=d["created_at"],
        champion=d["user_id"] in crew,
    )


@router.get("/posts", response_model=list[Post])
async def list_posts(limit: int = 30, viewer: Optional[dict] = Depends(optional_member)):
    docs = await db.posts.find({"hidden": False}, {"_id": 0}).sort("created_at", -1).to_list(min(limit, 100))
    _, crew = await reigning_crew()
    return [to_post(d, viewer, crew) for d in docs]


@router.post("/posts", response_model=Post)
async def create_post(
    text: str = Form(""), kind: str = Form("thought"), challenge_id: Optional[str] = Form(None),
    certificate_id: Optional[str] = Form(None), file: Optional[UploadFile] = File(None),
    member: dict = Depends(current_member),
):
    text = text.strip()[:1200]
    if kind not in KINDS:
        raise HTTPException(status_code=400, detail="Unknown post kind")
    if not text and not file:
        raise HTTPException(status_code=400, detail="Write something or add a photo")
    doc: dict = {"id": str(uuid.uuid4()), "user_id": member["user_id"], "game_name": member["game_name"],
                 "avatar": member["avatar"], "kind": kind, "text": text, "kudos": [], "flags": [], "comments": [],
                 "hidden": False, "created_at": datetime.now(timezone.utc)}
    if certificate_id:
        cert = await db.certificates.find_one({"id": certificate_id, "user_id": member["user_id"]}, {"_id": 0})
        if not cert:
            raise HTTPException(status_code=404, detail="Certificate not found")
        doc.update(certificate_id=cert["id"], challenge_id=cert["challenge_id"], challenge_title=cert["challenge_title_de"])
    elif challenge_id:
        ch = await db.challenges.find_one({"id": challenge_id}, {"_id": 0, "title_de": 1})
        if ch:
            doc.update(challenge_id=challenge_id, challenge_title=ch["title_de"])
    if file:
        if not (file.content_type or "").startswith("image/"):
            raise HTTPException(status_code=400, detail="Only images can be uploaded")
        data = await file.read()
        if len(data) > MAX_BYTES:
            raise HTTPException(status_code=413, detail="Image too large (max 8 MB)")
        ext = (file.filename or "img.jpg").rsplit(".", 1)[-1].lower()[:5]
        path = f"{APP_NAME}/uploads/{member['user_id']}/{uuid.uuid4()}.{ext}"
        result = await run_in_threadpool(put_object, path, data, file.content_type)
        await db.files.insert_one({"storage_path": result["path"], "content_type": file.content_type,
                                   "user_id": member["user_id"], "is_deleted": False,
                                   "created_at": datetime.now(timezone.utc)})
        doc["image_path"] = result["path"]
    await db.posts.insert_one(doc)
    return to_post(doc, member)


@router.get("/files/{path:path}")
async def serve_file(path: str):
    rec = await db.files.find_one({"storage_path": path, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=404, detail="File not found")
    data, ctype = await run_in_threadpool(get_object, path)
    return Response(content=data, media_type=rec.get("content_type") or ctype,
                    headers={"Cache-Control": "public, max-age=86400"})


async def _post(post_id: str) -> dict:
    doc = await db.posts.find_one({"id": post_id, "hidden": False}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    return doc


@router.post("/posts/{post_id}/kudos", response_model=Post)
async def toggle_kudos(post_id: str, member: dict = Depends(current_member)):
    doc = await _post(post_id)
    op = "$pull" if member["user_id"] in doc.get("kudos", []) else "$addToSet"
    await db.posts.update_one({"id": post_id}, {op: {"kudos": member["user_id"]}})
    return to_post(await _post(post_id), member)


@router.post("/posts/{post_id}/comments", response_model=Post)
async def add_comment(post_id: str, body: CommentIn, member: dict = Depends(current_member)):
    await _post(post_id)
    c = Comment(user_id=member["user_id"], game_name=member["game_name"], avatar=member["avatar"], text=body.text.strip())
    await db.posts.update_one({"id": post_id}, {"$push": {"comments": c.model_dump()}})
    return to_post(await _post(post_id), member)


@router.post("/posts/{post_id}/flag")
async def flag_post(post_id: str, member: dict = Depends(current_member)):
    await _post(post_id)
    await db.posts.update_one({"id": post_id}, {"$addToSet": {"flags": member["user_id"]}})
    return {"ok": True}


@router.delete("/posts/{post_id}")
async def delete_post(post_id: str, member: dict = Depends(current_member)):
    scope = {} if member["role"] == "admin" else {"user_id": member["user_id"]}
    res = await db.posts.update_one({"id": post_id, **scope}, {"$set": {"hidden": True, "deleted": True}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}
