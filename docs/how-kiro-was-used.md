# How Kiro was used — PrizeRadar (Kiroween 2026)

PrizeRadar was built **spec-driven with Kiro CLI** (`kiro-cli 3.6.2`,
signed in with an AWS Builder ID via device flow).

## 1. Specs — `.kiro/specs/prizeradar/`

- `requirements.md` — 9 user stories (US-1…US-9) with acceptance criteria:
  ranked opportunities, EV scoring, deadline alerts, LLM verdicts with
  fallback, new-opportunity detection, dedupe, honest data, free-tier
  deployment, Kiroween rules compliance.
- `design.md` — architecture (single Cloudflare Worker + Durable Object
  snapshot store), data model, EV formula, source adapters, refresh
  pipeline, LLM policy, API surface.
- `tasks.md` — phased checklist (scaffold → core → dashboard → deploy →
  demo → submit), updated as work landed.

Every code file traces to the spec: the EV formula in `src/scoring.ts`
is US-2, the refresh pipeline in `src/refresh.ts` is US-5/US-6, the
verdict fallback in `src/llm.ts` is US-4.

## 2. Steering — `.kiro/steering/`

- `product.md` — blunt, honest tone; no hype; unknown numbers are shown
  as unknown, never invented.
- `tech.md` — TypeScript strict, Hono, static frontend, Durable Object
  storage, OpenRouter free-tier only, every LLM call has a heuristic
  fallback, no spending ever.
- `structure.md` — repo layout and the rule that scoring/dedupe stay pure
  and testable without network.

## 3. Hooks — `.kiro/hooks/prizeradar-hooks.json`

Three documented guardrails: block secrets from commits, never gitignore
`.kiro` (disqualification risk), spec-first changes to scoring or the data
model.

## 4. What Kiro changed during the build (evidence the spec process worked)

- **Persistence, twice.** The spec said KV. The build VM's Cloudflare
  token has no KV permission (verified: `kv namespace create` →
  Authentication error 10000), so v1 shipped on the Cache API — which
  then failed live (snapshot written by the refresh was invisible to the
  next request: per-colo cache, not coherent). The fix — a Durable Object
  snapshot store — is documented in `src/store.ts` with the full
  reasoning, and the spec/design were updated in the same change.
- **HackerOne.** Research (verified by curl) proved Hacktivity is not
  fetchable anonymously (SPA shell, `overview.json` → 406, official API
  needs a token). The adapter throws instead of silently returning
  nothing, so the refresh falls back to labeled seed rows.
- **Zyrelyx was invisible.** The live Devpost feed buries small
  hackathons (Zyrelyx is past page 6 of the default listing), so the
  seed list became a curated watchlist merged in always — live data wins
  field-by-field, seed rows stay labeled. Zyrelyx now ranks #1 at EV 100,
  which is exactly the product's thesis.

## 5. Verification

- `npm run typecheck` — clean. `npm test` — 11/11 pass (EV math,
  dedupe, ranking, Devpost/Intigriti parsers, heuristic verdicts).
- Live adapters verified from the VM before deploy: Devpost 13 rows,
  Intigriti 7 bounty programs.
- Live app verified after deploy: `POST /api/refresh` → 26
  opportunities; two consecutive `GET /api/stats` return the identical
  snapshot (Durable Object persistence confirmed).
