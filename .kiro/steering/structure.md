# Steering — Structure

```
prizeradar/
├── .kiro/                    # Kiro spec-driven dev (NEVER gitignore this)
│   ├── specs/prizeradar/     # requirements.md, design.md, tasks.md
│   ├── steering/             # product.md, tech.md, structure.md
│   └── hooks/                # agent hooks (JSON)
├── workers/                  # Cloudflare Worker (Hono API + cron + assets)
│   ├── src/
│   │   ├── index.ts          # Hono app + scheduled() entry
│   │   ├── types.ts          # Opportunity model
│   │   ├── scoring.ts        # EV scoring (pure, tested)
│   │   ├── llm.ts            # OpenRouter free-tier + heuristic fallback
│   │   ├── refresh.ts        # fetch → normalize → dedupe → diff → KV
│   │   └── sources/          # devpost.ts, hackerone.ts, intigriti.ts, seed.ts
│   ├── public/               # dashboard (index.html, app.js, styles.css)
│   ├── test/                 # node --test unit tests
│   ├── wrangler.toml
│   ├── package.json
│   └── tsconfig.json
├── README.md
└── LICENSE                   # MIT
```

Rules:
- `src/scoring.ts` and `src/refresh.ts` (dedupe/diff) must stay pure and
  testable without network.
- Source adapters only fetch and normalize; they never write to KV.
- The dashboard never calls the LLM directly; verdicts come from the API.
