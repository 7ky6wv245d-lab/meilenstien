# Meilenstein — Spec (web, Phase 1+2)
Berlin community for running, clean-ups and step challenges. Bilingual (DE default, EN toggle in header; signed-in choice saved to /api/me).

## Auth & roles
- Emergent-managed Clerk (email+password, Google). Pages /sign-in, /sign-up. Token sent as Bearer via lib/api.ts.
- Roles: admin, member (backend/lib/members.py). The owner email set there becomes admin on first sign-in. Admins can change roles at Admin → Members.
- Members never show real names: on first sign-in each gets a unique artistic guild name + matching character portrait.

## Data (Mongo collections)
users, challenges (type run|cleanup|steps, unit km|steps|rsvp, status open|proposed|rejected|archived), participations,
certificates, vouchers (single-use, assigned on completion of partner challenges), promos (member-shared codes), posts (kudos, comments, flags, hidden).

## Key flows
- / landing manifesto + stats + featured drag-to-join. /challenges official + proposals (propose dialog; 10 waitlist joins auto-opens).
- /challenges/:id room: join (drag), log progress (km/steps) or check-in (clean-up, after start date), withdraw; completion mints certificate (+ voucher) and shows MedalReveal.
- /community wall: posts with optional photo (object storage, served via /api/files/...), kudos, comments, flag, delete own.
- /atelier (auth): persona, active chapters, certificates (PDF /api/certificates/{id}/pdf, share /certificate/:id), vouchers wallet, gated medals, community promo codes.
- /admin (admin): overview, create/archive/reopen challenges, approve/reject proposals, mint vouchers, moderation, member roles.
- /map (public, also on landing): 12 Berlin Bezirke glow by finished chapters/km/steps (/api/impact, shapes /api/districts from backend/data/bezirke.geojson); challenge pins link to rooms. OSM tiles re-toned via CSS.
- Challenges carry district/lat/lng: admin form + propose dialog have a district picker AND pin drop (pin decides district, backend lib/geo.py resolve()).
- Character progression (backend/lib/progression.py): XP from certificates (cleanup 150, run 60+10/km, steps 60+3/1000) + posts (10, cap 30) + kudos received (2). 10 levels with ranks (i18n levels.*), avatar frame evolves at L3/5/7/9 (LevelAvatar). Attributes stamina/care/persistence/community, 8 badges. Me.character; Participant.level; CompletionResult.level_up → LevelUp banner/dialog.
- Live activity ticker (/api/activity) on landing, community, map. City quest bar (1000 km) on landing.
- Step import: POST /api/steps/import (Apple Health export.zip/export.xml, or CSV date+steps). Stored per day in step_days ($max), credited to joined open step challenges from max(start, join date) via participation.imported_steps (idempotent).
- Installable PWA: public/manifest.webmanifest, public/sw.js (never caches /api), install button (menu, landing) + mobile banner; 5-tab mobile nav.
- District Rivalry (/api/rivalry, routers/rivalry.py): calendar-month contest, points per finished chapter in a district (clean-up 10, run 6, steps 4; ties: clean-ups, members). Last finished month's winner = reigning crest on the map (Crest marker + glowing border) until the next winner; hall of champions (12 months). Shown on /map and landing (RivalryBoard).
- Story card: client canvas 1080x1920 PNG (lib/levelCard.ts) via LevelCardButton — on the character sheet, level-up dialog and certificate reveal level-up banner. Download only.
- Theme "dawn & dusk": base tokens are dusk (soft dark green); `.zone-dawn` re-scopes tokens to light linen. Pages start in a dawn band (PageHero) that melts into dusk via <Blend> (gradient sky, glowing horizon, breathing sun, fireflies). Landing is ONE journey: dawn (hero/stats/ticker) melts once into dusk for everything else (no second bright zone). Maps live in dusk (dark tile filter, dusk district palette). Type colours via --type-run/--type-cleanup per zone.
- Champion perk: routers/rivalry.py reigning_crew() (60 s cache) = last month's winning district + members who finished a chapter there that month. They get Me.champion (district) and champion=true on Participant/ActivityItem/Post → crest on LevelAvatar/PostCard, character-sheet champion box, crest on story card.
- Animated story card: lib/levelCard.ts paint(ts) frames (rising sun, breathing glow, fireflies, text reveal); live canvas preview; recordLevelCardVideo() records 6 s at 720x1280 via MediaRecorder (MP4 where supported, else WebM). Still PNG mode kept.
- Story card styles: dawn / forest / spree (lib/levelCard.ts PALETTES), picker in LevelCardButton dialog.
Deferred: native store app, live Apple Health/Health Connect sync, payments/medals, push, Resend email, leaderboards, CMS.

- Interaction layer (components/Interaction.tsx): ScrollTrack (copper running-lane progress line under header with runner dot), PointerGlow (soft cursor light, desktop), Tilt (3D tilt + sheen on challenge cards).
- Free hosting: vercel.json (frontend build → frontend/dist, rewrites /api/* → api/index.py which imports backend/server.py app; includeFiles backend/**), slim root requirements.txt, .vercelignore, DEPLOY_VERCEL.md (Atlas + Clerk + Vercel env vars), SELF_HOSTING.md (VPS + nginx). Source zip for the user at frontend/public/download/meilenstein-<token>.zip (no .env/memory/tests).
