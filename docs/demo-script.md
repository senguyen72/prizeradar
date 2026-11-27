# PrizeRadar — Demo video script (2 minutes)

**Target:** under 3 minutes (Kiroween rule). Planned runtime: **~2:00**.
**Format:** screen capture of the live app (1920×1080, browser at 100% zoom,
cursor visible, no facecam) + English TTS narration + on-screen captions.
**Record:** 02/12. Se reviews the cut before upload to YouTube (public).
**Live app:** https://prizeradar.vulnari-staging.workers.dev

Narration pace: ~150 words/minute → ~300 words total. Keep each scene's
spoken lines inside its time box; if a take runs long, cut words, never
speed up the TTS.

---

## Scene 1 — Hook (0:00–0:10) · Dashboard, top of page

**On screen:** Live dashboard, scrolled to top. Zyrelyx card visible at #1
(EV 100). Slow scroll down ~1 screen so 3–4 cards pass.

**Narration:**
> "Every week, thousands of hackathons and bug bounties promise you money.
> Most of them are a bad bet — and the lists that rank them are sorted by
> hype, not by math. PrizeRadar ranks them by expected value instead."

## Scene 2 — The problem (0:10–0:32) · Devpost listing vs PrizeRadar

**On screen:** Cut to a Devpost hackathon listing page (browser tab),
scroll: Kiroween on top, Zyrelyx nowhere in the first pages. Cut back to
PrizeRadar: Zyrelyx at #1, Kiroween far below it.

**Narration:**
> "Take this one. Kiroween offers thirty thousand dollars — and almost
> twenty thousand people signed up. Zyrelyx offers fifteen thousand, with
> forty-one entrants. The big list buries Zyrelyx on page six. PrizeRadar
> puts it first, because fifteen thousand divided by forty-one beats thirty
> thousand divided by twenty thousand."

## Scene 3 — The formula (0:32–0:58) · One card, close-up

**On screen:** Hover/click the Zyrelyx card. Zoom on the EV badge (100/100),
prize, participants, deadline countdown, and the 2-line verdict. Then the
Kiroween card for contrast (EV much lower).

**Narration:**
> "The score is simple: prize, divided by participants, divided by
> difficulty — log-scaled to a hundred. Every card shows the math, the
> deadline countdown, and a short verdict: why it's worth playing, or
> where the trap is. Nothing is hidden behind a black box."

## Scene 4 — Features (0:58–1:25) · Filters in action

**On screen:** Click through, one action each, no lingering:
1. Type "bounty" in search → list filters.
2. Source filter → Intigriti only.
3. Sort by deadline → nearest deadline first.
4. "Ending soon" checkbox → red ENDING SOON badges.
5. Point at a "seed data" badge and a "source stale" badge on a HackerOne row.

**Narration:**
> "Search, filter by source, sort by deadline or by EV. Ending-soon
> warnings, and a NEW badge on anything first seen this week. And it's
> honest about its data: seeded rows are labeled, and when a source can't
> be fetched, the last good snapshot stays up — flagged stale, never
> silently dropped."

## Scene 5 — Autonomy (1:25–1:48) · Refresh + cron

**On screen:** Click "Refresh now" → spinner → "Last refresh" timestamp
updates. Then show the repo: `.kiro/specs/prizeradar/` file tree, then
`wrangler.toml` with the `crons = ["0 */6 * * *"]` line highlighted.

**Narration:**
> "Nobody babysits it. A cron refreshes every public source every six
> hours, new opportunities get flagged automatically, and the snapshot
> lives in a Durable Object — so the dashboard is always current, even
> when nobody is watching."

## Scene 6 — Close (1:48–2:00) · Dashboard top + links

**On screen:** Back to the dashboard top. End card (static text overlay):
"PrizeRadar — hunt prizes by expected value. Live demo + source in the
description. Built with Kiro."

**Narration:**
> "PrizeRadar: hunt prizes by expected value. Built spec-first with Kiro,
> running on Cloudflare's free tier, with zero dollars spent. Links are in
> the description — go find a prize worth your time."

---

## Recording checklist (02/12)

- [ ] Fresh `POST /api/refresh` right before recording so the "Last refresh"
      timestamp is current and Zyrelyx is still #1.
- [ ] Close other tabs; hide bookmarks bar; dark or light browser theme —
      pick one and keep it for all scenes.
- [ ] Record each scene as a separate take; assemble in order; captions on.
- [ ] TTS voice: neutral English, steady pace; re-record any line that
      runs past its scene's time box.
- [ ] Final cut < 3:00 (target 2:00). Export 1080p, upload to YouTube as
      Public, paste the link into `SUBMISSION.md` and the Devpost form.
- [ ] Se approves the cut before upload.
