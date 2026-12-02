# 🎃 PrizeRadar

**Prize-hunting agent — Kiroween 2026, Frankenstein category.**

PrizeRadar aggregates **public** money opportunities — open hackathons
(Devpost), public bug-bounty programs (Intigriti) — into one dashboard
ranked by **expected value**, so a solo hunter can see at a glance which
opportunity is worth their time.

> **EV = prize ÷ participants ÷ difficulty**, log-scaled to 0–100.
> A $15,000 prize with 41 entrants beats a $100,000 prize with 22,704.

Live demo: https://prizeradar.vulnari-staging.workers.dev

## What it does

- **Ranked dashboard** — every open opportunity with prize, participants,
  deadline countdown, EV score, and a 2–3 line verdict ("why worth playing /
  where the trap is").
- **Deadline alerts** — red ENDING SOON badge + countdown for anything due
  within 72 hours; "ending soon" filter.
- **New-opportunity detection** — the 6-hourly refresh diffs against the
  stored snapshot; first-seen items get a NEW badge for 7 days.
- **LLM verdicts** — OpenRouter free-tier model when `OPENROUTER_API_KEY`
  is set, deterministic heuristic fallback otherwise (never blank).
- **Honest data** — public sources only, no logins, no paid APIs. Every row
  links to its source page. When a source fails, the last good snapshot is
  kept and flagged "stale". Seed rows are labeled "seed data".

## Sources (v1)

| Source | How | Status |
|---|---|---|
| Devpost | `GET devpost.com/api/hackathons` (public JSON, no auth) | ✅ live |
| Intigriti | Algolia hits embedded in the SSR HTML of the public programs page | ✅ live (top 24) |
| HackerOne Hacktivity | — | ❌ not fetchable anonymously (SPA + 406); covered by seed data until an API token is added |

Full source research: [`data-sources-research.md`](../data-sources-research.md)
in the planning folder (kept out of this repo).

## Run it

```bash
cd workers
npm install
npm test          # unit tests (scoring, parsers, verdicts)
npm run typecheck
npm run dev       # local wrangler dev server
npm run deploy    # deploys Worker + Durable Object + static dashboard
curl -X POST https://<worker>/api/refresh   # first snapshot
```

Optional: `npx wrangler secret put OPENROUTER_API_KEY` for LLM verdicts.
Without it, heuristic verdicts are used.

## How Kiro was used

Spec-driven development with **Kiro CLI** (`kiro-cli 3.6.2`, Builder ID):

- **Specs** — `.kiro/specs/prizeradar/` holds `requirements.md`,
  `design.md`, `tasks.md`. Every feature traces to a requirement.
- **Steering** — `.kiro/steering/` (`product.md`, `tech.md`,
  `structure.md`) sets the rules: public data only, free tier only,
  heuristic fallback for every LLM call.
- **Hooks** — `.kiro/hooks/prizeradar-hooks.json` documents the guardrails
  (no secrets in the repo, never gitignore `.kiro`, spec-first changes).

## License

MIT — see [LICENSE](LICENSE).
