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
Deferred: mobile app, health sync, payments/medals, push, Resend email, leaderboards, CMS.
