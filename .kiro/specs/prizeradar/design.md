# PrizeRadar — Design

## Architecture (100% Cloudflare free tier)

```
                    ┌────────────────────────────┐
                    │  Cloudflare Worker (Hono)  │
                    │  · GET /api/opportunities  │
  ┌──────────┐      │  · GET /api/stats          │
  │ Devpost  │──┐   │  · GET / (dashboard SPA)   │
  └──────────┘  │   │  · cron: refresh 6-hourly  │
  ┌──────────┐  ├──▶│  · KV: snapshot + meta     │
  │ HackerOne│──┤   │  · LLM verdicts (OpenRouter│
  └──────────┘  │   │    free-tier, heuristic    │
  ┌──────────┐  │   │    fallback)               │
  │ Intigriti│──┘   └────────────────────────────┘
  └──────────┘
```

Single Worker serves both the JSON API and the static dashboard (Workers
Static Assets), so one `wrangler deploy` produces one public URL. A
Durable Object (`SnapshotStore`, SQLite-backed) holds the latest snapshot
(`prizeradar:snapshot`) — chosen because the Cloudflare token on the build
VM has no KV permission, and the Cache API proved per-colo (a snapshot
written by one request was invisible to the next). See `src/store.ts`.

## Data model

```ts
interface Opportunity {
  id: string;            // stable: source + slug of normalized title
  title: string;
  organizer: string;
  source: "devpost" | "hackerone" | "intigriti";
  sources: string[];     // all sources carrying it (after dedupe)
  url: string;           // canonical public page
  category: "hackathon" | "bounty" | "grant";
  prizeUsd: number;      // top prize, or total pool when top is unknown
  prizeNote: string;     // e.g. "1st $30,000 · pool $100,000+"
  participants: number | null;
  participantsKnown: boolean;
  deadline: string | null; // ISO 8601
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  firstSeen: string;     // ISO, when the radar first saw it
  lastSeen: string;      // ISO
  isNew: boolean;        // firstSeen within 7 days
  evRaw: number;         // prize / max(participants,1) / difficulty
  evScore: number;       // 0–100 log-scaled display score
  verdict: string;       // LLM or heuristic, 2–3 lines
  verdictSource: "llm" | "heuristic";
}
```

## EV scoring (`src/scoring.ts`)

```
evRaw   = prizeUsd / max(participants ?? DEFAULT_PARTICIPANTS, 1) / difficulty
evScore = 100 * log10(1 + evRaw) / log10(1 + EV_REF)
```

- `DEFAULT_PARTICIPANTS = 500` (conservative) when the source does not
  publish a count; the row is flagged "participants unknown".
- `EV_REF = 100` ($100 per entrant per difficulty point maps to ~100).
- Difficulty is a per-source heuristic, documented in code:
  - Devpost hackathon: 2–4 by prize size and registrant count.
  - HackerOne/Intigriti bounty program: 3–5 by reward ceiling and scope size.
- Ranking: `evScore` desc, tie-break by earliest deadline.

## Sources (`src/sources/`)

Each adapter implements `fetchSource(): Promise<RawOpportunity[]>` and
returns normalized rows. All adapters use plain `fetch` with a browser
User-Agent, no auth, no headless browser.

| Source | How | Fallback |
|---|---|---|
| Devpost | Public hackathon listing (HTML/JSON feed) | Seed list from the project's own research file, marked `seeded` — merged in always (live wins field-by-field); covers high-EV small hackathons the default listing buries |
| HackerOne Hacktivity | Public Hacktivity JSON endpoint | Seed list, marked `seeded` |
| Intigriti | Public programs listing | Seed list, marked `seeded` |

A source that fails keeps its last good snapshot and sets `stale: true` in
meta — the dashboard shows a warning instead of dropping rows.

## Refresh pipeline (cron, every 6h)

1. Fetch all adapters in parallel (10s timeout each).
2. Normalize → dedupe on `(normalized title, organizer)` and URL.
3. Diff against stored snapshot: new ids get `firstSeen = now`, `isNew`.
4. Score every row; generate verdicts (LLM if `OPENROUTER_API_KEY` is set,
   else heuristic; verdicts only for new/changed rows to save calls).
5. Write snapshot + meta to KV (single atomic put each).

## LLM verdicts (`src/llm.ts`)

- Provider: OpenRouter, free-tier model
  (`meta-llama/llama-3.3-70b-instruct:free`, fallback
  `google/gemma-3-27b-it:free`), temperature 0.3, max 120 tokens.
- Prompt: title, organizer, prize, participants, deadline, difficulty →
  "2–3 lines: why worth playing / where the trap is. Be concrete, no hype."
- Heuristic fallback (no key / error / timeout): template built from the
  numbers, e.g. high $/entrant + near deadline → "High EV but the clock is
  short — only enter if you can ship in X days."

## API

- `GET /api/opportunities?sort=ev|deadline&source=devpost|hackerone|intigriti&q=&endingSoon=1&newOnly=1`
- `GET /api/opportunities/:id`
- `GET /api/stats` → counts per source, last refresh, stale flags
- `GET /` → dashboard (static assets)

## Dashboard (`public/`)

Single-page, no build step: `index.html` + `app.js` + `styles.css`.
Halloween theme (dark, pumpkin orange, ghost purple) — a nod to Kiroween
and a shot at Best Demo. Features: EV-ranked table, source filter,
"ending soon" filter, search box, countdown badges, NEW badges, verdict
expandable per row, last-refresh + stale warnings in the footer.

## Security / honesty

- No secrets in the repo. `OPENROUTER_API_KEY` is a Worker secret, never
  committed. `.dev.vars` is gitignored.
- No user data is collected. No cookies, no analytics.
- Every row links to its public source page.
