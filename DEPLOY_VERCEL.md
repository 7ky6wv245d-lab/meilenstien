# Meilenstein — free hosting with GitHub + Vercel

The same app (website + `/api` backend) runs on Vercel's free plan. The backend runs as a
serverless Python function (`api/index.py`); the database is a free MongoDB Atlas cluster;
sign-in is a free Clerk app.

## 1. Free accounts you need (all have free tiers)
1. **GitHub** — holds the code.
2. **Vercel** — https://vercel.com, sign in with GitHub.
3. **MongoDB Atlas** — https://www.mongodb.com/atlas → create a free **M0** cluster.
   - *Database Access*: add a user + password.
   - *Network Access*: add `0.0.0.0/0` (Vercel has no fixed IPs).
   - *Connect → Drivers*: copy the connection string, e.g.
     `mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/?retryWrites=true&w=majority`
4. **Clerk** — https://dashboard.clerk.com → *Create application* → enable **Email + password** and **Google**.
   Copy the **Publishable key** and **Secret key** (API keys page).

## 2. Put the code on GitHub
Use Emergent's **Save to GitHub** (or unzip the downloaded project and push it):
```bash
cd meilenstein
git init && git add . && git commit -m "Meilenstein"
git branch -M main
git remote add origin https://github.com/<you>/meilenstein.git
git push -u origin main
```
`.env` files are git-ignored — your keys never go to GitHub.

## 3. Deploy on Vercel
1. Vercel → **Add New… → Project** → import the `meilenstein` repo.
2. **Root Directory**: leave as the repo root (where `vercel.json` is). Framework preset: *Other*.
   Build/install/output settings come from `vercel.json` automatically.
3. **Environment Variables** (Settings → Environment Variables):

| Name | Value |
|---|---|
| `MONGO_URL` | your Atlas connection string |
| `DB_NAME` | `meilenstein` |
| `CORS_ORIGINS` | `https://<your-project>.vercel.app` (add your own domain later, comma-separated) |
| `CLERK_PUBLISHABLE_KEY` | `pk_test_…` or `pk_live_…` |
| `CLERK_SECRET_KEY` | `sk_test_…` or `sk_live_…` |
| `ADMIN_EMAIL` | your email (becomes admin on first sign-up) |
| `APP_TZ` | `Europe/Berlin` |
| `EMERGENT_LLM_KEY` | optional — only for community photo uploads (see below) |

4. Click **Deploy**. Your site is live at `https://<your-project>.vercel.app`.
5. In Clerk → *Domains / Allowed origins*, add that Vercel URL (and later your own domain).

## 4. Demo content (optional, run once from your computer)
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r ../requirements.txt
MONGO_URL="mongodb+srv://…" DB_NAME=meilenstein python seed.py
```

## 5. Your own domain (free on Vercel)
Vercel → Project → **Settings → Domains** → add `meilenstein.berlin` (or similar) and set the DNS
records Vercel shows at your domain registrar. HTTPS is automatic. Add the domain to `CORS_ORIGINS`
and to Clerk, then **Redeploy**.

## 6. Free-plan limits to know
- **Uploads max 4.5 MB per request** (Vercel limit): community photos are fine; for step import use a
  **CSV** export (date + steps) — a full Apple Health `export.zip` is usually too big for Vercel.
- Each API call may take up to 60 s; the first call after a quiet period is slower (cold start).
- **Photo uploads** use Emergent object storage (`backend/lib/storage.py`). Without an `EMERGENT_LLM_KEY`
  text posts still work; to store photos elsewhere, swap that file for Cloudinary/S3/Vercel Blob.
- Atlas M0 = 512 MB storage — plenty for a growing community.

## 7. Updating
Every `git push` to `main` redeploys automatically.

## 8. Run everything locally
```bash
# terminal 1 — backend
cd backend && source .venv/bin/activate
cp .env.example .env    # fill in MONGO_URL etc.
uvicorn server:app --reload --port 8001
# terminal 2 — frontend (proxies /api to :8001)
cd frontend && yarn install && yarn dev
```
