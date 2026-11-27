# PrizeRadar — Devpost submission draft (Kiroween 2026, Frankenstein)

**DO NOT SUBMIT YET — Se clicks Submit on Devpost before 05:00 05/12 VN.
Video link is TBD (recorded 02/12).**

## Project name
PrizeRadar

## Tagline
Public hackathons & bug bounties, ranked by expected value — not by hype.

## Description (Devpost "tell us about your project")
PrizeRadar is a prize-hunting agent for solo builders with no budget. It
aggregates public money opportunities — open hackathons from Devpost and
public bug-bounty programs from Intigriti (HackerOne Hacktivity is not
fetchable anonymously, so its programs are covered by a labeled seed list
until an API token is added) — and ranks them by expected value:

**EV = prize ÷ participants ÷ difficulty**, log-scaled to 0–100.

That one formula is the whole point: a $15,000 prize with 41 entrants
(Zyrelyx) beats a $30,000 prize with 19,678 entrants (Kiroween), and the
dashboard shows you why instead of asking you to trust it.

Features:
- EV-ranked dashboard (default sort), re-sortable by deadline, filterable
  by source, searchable.
- Deadline countdowns + red ENDING SOON badges (≤ 72h) and an
  "ending soon" filter.
- New-opportunity detection: the 6-hourly refresh diffs against the stored
  snapshot; first-seen items get a NEW badge for 7 days.
- A 2–3 line verdict per opportunity ("why it's worth playing / where the
  trap is") from an OpenRouter free-tier LLM, with a deterministic heuristic
  fallback so the verdict is never blank.
- Honest data: public sources only, no logins, no paid APIs. Every row
  links to its source page. Seed rows are labeled "seed data". When a
  source fails, the last good snapshot is kept and flagged "stale".

## Links
- App (live): https://prizeradar.vulnari-staging.workers.dev
- Source (public, MIT): https://github.com/senguyen72/prizeradar
- Demo video (< 3 min, YouTube public): TBD — recorded 02/12

## Category
Frankenstein

## Built with
TypeScript, Hono, Cloudflare Workers (free tier), Durable Objects
(snapshot storage), OpenRouter free-tier LLM, Kiro CLI (spec-driven dev).

## How Kiro was used (Devpost write-up field — short version)
PrizeRadar was built spec-first with Kiro CLI (v3.6.2, Builder ID):
- `.kiro/specs/prizeradar/` — requirements, design, and task list; every
  feature traces to a requirement (US-1…US-9).
- `.kiro/steering/` — product/tech/structure rules: public data only,
  free tier only, heuristic fallback for every LLM call.
- `.kiro/hooks/prizeradar-hooks.json` — guardrails: no secrets in the repo,
  never gitignore `.kiro`, spec-first changes.
- The EV formula, the source adapters, and the fallback strategy were all
  written from the spec, then verified live (Devpost API: 13 rows;
  Intigriti SSR: 7 bounty programs; 11/11 unit tests green).

Full version: `docs/how-kiro-was-used.md`.
