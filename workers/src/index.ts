import { Hono } from "hono";
export { SnapshotStore } from "./snapshot-store";
import { refresh } from "./refresh";
import { loadSnapshot } from "./store";
import { rankOpportunities } from "./scoring";
import type { Env, Opportunity, Snapshot } from "./types";

const app = new Hono<{ Bindings: Env }>();

function emptySnapshot(): Snapshot {
  return { generatedAt: new Date().toISOString(), opportunities: [], meta: { perSource: {
    devpost: { ok: false, count: 0, error: "no snapshot yet" },
    hackerone: { ok: false, count: 0, error: "no snapshot yet" },
    intigriti: { ok: false, count: 0, error: "no snapshot yet" },
  } } };
}

function filterOpps(opps: Opportunity[], c: { sort?: string; source?: string; q?: string; endingSoon?: string; newOnly?: string }): Opportunity[] {
  let out = [...opps];
  if (c.source) out = out.filter((o) => o.source === c.source || o.sources.includes(c.source as never));
  if (c.q) {
    const q = c.q.toLowerCase();
    out = out.filter((o) => `${o.title} ${o.organizer} ${o.tags.join(" ")}`.toLowerCase().includes(q));
  }
  if (c.endingSoon === "1") {
    out = out.filter((o) => {
      if (!o.deadline) return false;
      const d = (new Date(o.deadline).getTime() - Date.now()) / 86_400_000;
      return d >= 0 && d <= 7;
    });
  }
  if (c.newOnly === "1") out = out.filter((o) => o.isNew);
  if (c.sort === "deadline") {
    out.sort((a, b) => {
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return +new Date(a.deadline) - +new Date(b.deadline);
    });
  } else {
    out = rankOpportunities(out);
  }
  return out;
}

app.get("/api/opportunities", async (c) => {
  const snap = (await loadSnapshot(c.env)) ?? emptySnapshot();
  const list = filterOpps(snap.opportunities, {
    sort: c.req.query("sort"),
    source: c.req.query("source"),
    q: c.req.query("q"),
    endingSoon: c.req.query("endingSoon"),
    newOnly: c.req.query("newOnly"),
  });
  return c.json({ generatedAt: snap.generatedAt, meta: snap.meta, count: list.length, opportunities: list });
});

app.get("/api/opportunities/:id", async (c) => {
  const snap = (await loadSnapshot(c.env)) ?? emptySnapshot();
  const opp = snap.opportunities.find((o) => o.id === c.req.param("id"));
  if (!opp) return c.json({ error: "not found" }, 404);
  return c.json(opp);
});

app.get("/api/stats", async (c) => {
  const snap = (await loadSnapshot(c.env)) ?? emptySnapshot();
  const bySource: Record<string, number> = {};
  for (const o of snap.opportunities) bySource[o.source] = (bySource[o.source] ?? 0) + 1;
  return c.json({
    generatedAt: snap.generatedAt,
    total: snap.opportunities.length,
    newCount: snap.opportunities.filter((o) => o.isNew).length,
    bySource,
    perSource: snap.meta.perSource,
  });
});

// Manual refresh (cron also calls refresh()). No auth in v1 — the job is
// idempotent and read-only against public sources; rate-limited by
// Durable Object writes.
app.post("/api/refresh", async (c) => {
  const snap = await refresh(c.env);
  return c.json({ ok: true, generatedAt: snap.generatedAt, count: snap.opportunities.length });
});

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(refresh(env));
  },
};
