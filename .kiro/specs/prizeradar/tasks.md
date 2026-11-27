# PrizeRadar — Tasks

Kiroween 2026 · deadline: submit before 2026-12-05 05:00 VN (2026-12-04 14:00 PT)

## Phase 1 — Scaffold (28/11)
- [x] Create public repo `senguyen72/prizeradar` (MIT LICENSE)
- [x] Install Kiro CLI 3.6.2 on VM
- [ ] Kiro CLI device-flow auth (needs Se: open URL, confirm code — first code ZGDF-JSBQ expired when the VM rebooted; re-run `kiro-cli login --license free --use-device-flow` when Se is ready)
- [x] Write spec: requirements / design / tasks in `.kiro/specs/prizeradar/`
- [x] Write steering docs in `.kiro/steering/`
- [x] Write agent hooks in `.kiro/hooks/`

## Phase 2 — Core (28–29/11)
- [x] `src/types.ts` — Opportunity model
- [x] `src/scoring.ts` — EV scoring + unit tests (pure functions, no network)
- [x] `src/sources/devpost.ts` — Devpost adapter (verified live: 13 rows)
- [x] `src/sources/hackerone.ts` — HackerOne: verified NOT fetchable anonymously; throws so seed fallback applies
- [x] `src/sources/intigriti.ts` — Intigriti adapter (verified live: 7 bounty programs)
- [x] `src/sources/seed.ts` — honest seed list (marked `seeded`) as fallback
- [x] `src/refresh.ts` — normalize → dedupe → diff → score → verdict → store
- [x] `src/llm.ts` — OpenRouter free-tier + heuristic fallback
- [x] `src/index.ts` — Hono app: API routes + static dashboard + cron trigger
- [x] `wrangler.toml` — Worker + Durable Object + cron (6h) + static assets
- [x] `npm run dev` smoke test locally (wrangler dev), `npm test` green (11/11)

## Phase 3 — Dashboard (29–30/11)
- [x] `public/index.html` + `app.js` + `styles.css` (Halloween theme)
- [x] EV table, source filter, ending-soon filter, search, countdowns, NEW badges
- [x] Footer: last refresh, per-source freshness, stale warnings

## Phase 4 — Deploy + verify (30/11–01/12) — DONE EARLY 27/11
- [x] Deployed to the live Worker URL (see README.md) (cron 6h, Durable Object snapshot)
- [x] Verified live: POST /api/refresh → 26 opportunities; GET /api/stats consistent across requests (re-verified 27/11)
- [ ] (Optional upgrade) KV persistence if Se creates a KV-capable token — Durable Object already works, not blocking

## Phase 5 — Demo + submission prep (02–03/12)
- [ ] Demo video < 3 min (screen capture + TTS narration; Se approves) — record 02/12
- [x] Demo script written (`docs/demo-script.md` — 2-min scene plan + English narration, 27/11)
- [x] Write-up: "How Kiro was used" (`docs/how-kiro-was-used.md`)
- [x] Devpost submission draft content (`SUBMISSION.md` — description, links, category Frankenstein; video link TBD)
- [ ] Full rules checklist re-verified (public repo, LICENSE, /.kiro, app URL, video)
- [ ] (Optional) Blog post for Bonus Blog Prize; X post #KiroweenHackathon26

## Phase 6 — Submit (04/12)
- [ ] Se clicks Submit on Devpost before 05:00 05/12 VN (Muse does NOT submit)
