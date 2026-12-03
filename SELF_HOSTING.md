# Meilenstein — self-hosting guide

Run Meilenstein on your own server and domain (e.g. `meilenstein.berlin`).

## 1. What you need
- A Linux server (Ubuntu 22.04+, 2 GB RAM is enough to start), your domain pointed at it (DNS A record)
- Python 3.11+, Node 20+ with Yarn, MongoDB 7 (local or MongoDB Atlas), Nginx, Certbot (free HTTPS)
- Your own **Clerk** account (https://clerk.com) — sign-in (email/password + Google)

## 2. Services that were Emergent-managed — replace them
| Feature | On Emergent | Self-hosted |
|---|---|---|
| Sign-in (Clerk) | managed keys | Create a Clerk app → copy **Publishable key** + **Secret key** into `backend/.env`. Enable Email+Password and Google. Add your domain under *Domains*. |
| Photo uploads (community wall) | Emergent object storage (`backend/lib/storage.py`, uses `EMERGENT_LLM_KEY`) | Keep it working with an Emergent key, **or** rewrite `lib/storage.py` `put_object/get_object` for S3 / Cloudflare R2 / local disk. Everything else works without it. |
| Map tiles | OpenStreetMap | Fine for light traffic; for heavy traffic use a tile provider (MapTiler, Stadia) and change `TILE_URL` in `frontend/src/lib/geo.ts`. |

## 3. Get the code
Use **Save to GitHub** (or download the code) from Emergent, then on the server:
```bash
git clone https://github.com/<you>/meilenstein.git && cd meilenstein
```

## 4. Backend
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then fill in the values
python seed.py         # optional: demo challenges, personas and history
uvicorn server:app --host 127.0.0.1 --port 8001 --workers 2
```
Run it permanently with systemd (`/etc/systemd/system/meilenstein.service`):
```ini
[Unit]
Description=Meilenstein API
After=network.target

[Service]
WorkingDirectory=/opt/meilenstein/backend
EnvironmentFile=/opt/meilenstein/backend/.env
ExecStart=/opt/meilenstein/backend/.venv/bin/uvicorn server:app --host 127.0.0.1 --port 8001 --workers 2
Restart=always

[Install]
WantedBy=multi-user.target
```
`sudo systemctl enable --now meilenstein`

## 5. Frontend
```bash
cd frontend
yarn install
yarn build            # outputs frontend/dist
```
The app always calls relative `/api/...`, so no frontend config is needed — Nginx serves `dist/` and proxies `/api`.

## 6. Nginx + HTTPS
`/etc/nginx/sites-available/meilenstein`:
```nginx
server {
    server_name meilenstein.example.com;
    root /opt/meilenstein/frontend/dist;
    client_max_body_size 600m;          # Apple Health export uploads

    location /api/ {
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
    }
    location = /sw.js { add_header Cache-Control "no-cache"; try_files $uri =404; }
    location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
    location / { try_files $uri /index.html; }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/meilenstein /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d meilenstein.example.com
```
HTTPS is required for sign-in, the installable app (PWA) and video recording of story cards.

## 7. Admin
The email in `ADMIN_EMAIL` becomes admin on first sign-up. Admins can promote others in Admin → Members.

## 8. Updating
`git pull` → `pip install -r requirements.txt` → `yarn install && yarn build` → `sudo systemctl restart meilenstein`.
