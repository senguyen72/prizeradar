# Steering — Tech

- Language: TypeScript (strict). Runtime: Cloudflare Workers (free tier).
- Framework: Hono for the API. No other server framework.
- Frontend: static HTML + vanilla JS + CSS. No build step, no framework.
- Storage: Durable Object only (snapshot). No KV (the build VM's
  Cloudflare token has no KV permission), no D1, no R2 in v1. See
  `src/store.ts` for the full reasoning.
- LLM: OpenRouter free-tier models only, via `fetch`. Never commit a key;
  read `OPENROUTER_API_KEY` from the Worker environment. Every LLM call
  must have a deterministic heuristic fallback.
- Data: public sources only. No auth, no cookies, no headless browser.
  Every adapter has a 10s fetch timeout and a seeded fallback.
- Tests: pure functions (scoring, dedupe, verdict templates) get unit tests
  runnable with `node --test`. Network code is tested by hand against the
  live public endpoints, never against production user data.
- No spending: if any step asks for a card, a paid key, or a paid tier —
  stop and report instead of proceeding.
