import { dedupe, makeId, toOpportunity } from "./scoring";
import { verdictFor } from "./llm";
import { loadSnapshot, saveSnapshot } from "./store";
import { SEED_OPPORTUNITIES } from "./sources/seed";
import { fetchDevpost } from "./sources/devpost";
import { fetchHackerOne } from "./sources/hackerone";
import { fetchIntigriti } from "./sources/intigriti";
import type { Env, Opportunity, RawOpportunity, Snapshot, SourceId } from "./types";

const FETCH_TIMEOUT_MS = 10_000;

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      p,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`timeout after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface SourceResult {
  rows: RawOpportunity[];
  ok: boolean;
  error?: string;
}

async function runSource(
  id: SourceId,
  fn: () => Promise<RawOpportunity[]>,
): Promise<SourceResult> {
  try {
    const rows = await withTimeout(fn(), FETCH_TIMEOUT_MS);
    return { rows, ok: true };
  } catch (err) {
    return { rows: [], ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Full refresh: fetch live sources, fall back to the seed list for any
 * source that fails, dedupe, diff against the stored snapshot (new items
 * get firstSeen = now), score, generate verdicts for new/changed rows,
 * and store the snapshot + meta in the Durable Object snapshot store.
 */
export async function refresh(env: Env): Promise<Snapshot> {
  const now = new Date();
  const nowIso = now.toISOString();

  const [devpost, hackerone, intigriti] = await Promise.all([
    runSource("devpost", fetchDevpost),
    runSource("hackerone", fetchHackerOne),
    runSource("intigriti", fetchIntigriti),
  ]);

  const perSource: Snapshot["meta"]["perSource"] = {
    devpost: { ok: devpost.ok, count: devpost.rows.length, error: devpost.error },
    hackerone: { ok: hackerone.ok, count: hackerone.rows.length, error: hackerone.error },
    intigriti: { ok: intigriti.ok, count: intigriti.rows.length, error: intigriti.error },
  };

  // Seed list = curated watchlist of hand-verified opportunities.
  // Seed rows are ALWAYS merged in: a live row wins field-by-field, but a
  // seed row with no live match (e.g. Zyrelyx — buried past page 6 of
  // Devpost's default listing) still appears, flagged seeded: true.
  // If a source fails outright, all of its seed rows apply as fallback.
  const liveRows = [...devpost.rows, ...hackerone.rows, ...intigriti.rows];
  const failedSources = (["devpost", "hackerone", "intigriti"] as SourceId[]).filter(
    (s) => !perSource[s].ok,
  );
  const liveKeys = new Set(liveRows.map((r) => `${r.source}|${r.title}`));
  const seedRows = SEED_OPPORTUNITIES.filter((r) => !liveKeys.has(`${r.source}|${r.title}`));

  const prev = await loadSnapshot(env);
  const prevById = new Map((prev?.opportunities ?? []).map((o) => [o.id, o]));

  const deduped = dedupe([...liveRows, ...seedRows]);
  const opportunities: Opportunity[] = [];
  for (const raw of deduped) {
    const isSeeded = seedRows.some((s) => s.title === raw.title && s.source === raw.source);
    const id = makeId(raw.source, raw.title, raw.organizer);
    const prevOpp = prevById.get(id);
    const firstSeen = prevOpp?.firstSeen ?? nowIso;
    const needsVerdict = !prevOpp || prevOpp.prizeUsd !== raw.prizeUsd || prevOpp.deadline !== raw.deadline;
    const base = toOpportunity(raw, {
      firstSeen,
      lastSeen: nowIso,
      verdict: prevOpp?.verdict ?? "",
      verdictSource: prevOpp?.verdictSource ?? "heuristic",
      seeded: isSeeded,
    });
    base.stale = isSeeded && failedSources.includes(raw.source);
    if (needsVerdict || !base.verdict) {
      const v = await verdictFor(env.OPENROUTER_API_KEY, base);
      base.verdict = v.verdict;
      base.verdictSource = v.source;
    }
    opportunities.push(base);
  }

  opportunities.sort((a, b) => b.evScore - a.evScore || (+new Date(a.deadline ?? "9999") - +new Date(b.deadline ?? "9999")));

  const snapshot: Snapshot = {
    generatedAt: nowIso,
    opportunities,
    meta: { perSource },
  };
  await saveSnapshot(env, snapshot);
  return snapshot;
}
