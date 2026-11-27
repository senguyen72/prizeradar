import type { Env, Snapshot } from "./types";

/**
 * Snapshot persistence via a Durable Object (SQLite-backed storage).
 *
 * Why not Workers KV: the Cloudflare API token available on this VM
 * (the Vulnari staging token) has Workers Scripts permission but NO
 * KV Storage permission — `kv namespace create` and KV reads both fail
 * with Authentication error [10000].
 *
 * Why not the Cache API: first tried — `caches.default` is per-colo, not
 * globally coherent, so a snapshot written by the refresh request was
 * invisible to the next API request from a different PoP (verified live:
 * POST /api/refresh returned count 20, the next GET returned 0).
 *
 * A Durable Object is a single global instance with strongly consistent
 * storage, deploys with the same Workers token, and fits the free tier
 * (100k requests/day; we do ~4 writes + a few hundred reads/day).
 * The rest of the code only calls loadSnapshot/saveSnapshot, so swapping
 * the backend later (KV, R2, D1) is a one-module change.
 */

const DO_NAME = "prizeradar-snapshot";

function stub(env: Env): DurableObjectStub {
  const id = env.SNAPSHOT_STORE.idFromName(DO_NAME);
  return env.SNAPSHOT_STORE.get(id);
}

export async function loadSnapshot(env: Env): Promise<Snapshot | null> {
  try {
    const res = await stub(env).fetch("https://do.internal/snapshot");
    if (!res.ok) return null;
    return (await res.json()) as Snapshot;
  } catch {
    return null;
  }
}

export async function saveSnapshot(env: Env, snapshot: Snapshot): Promise<void> {
  try {
    await stub(env).fetch("https://do.internal/snapshot", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    });
  } catch {
    // Storage failure must not fail the refresh.
  }
}
