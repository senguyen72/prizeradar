import type { Opportunity, RawOpportunity } from "./types";

/**
 * EV scoring — the heart of PrizeRadar.
 *
 *   evRaw   = prizeUsd / max(participants, 1) / difficulty
 *   evScore = 100 * log10(1 + evRaw) / log10(1 + EV_REF)
 *
 * evRaw is "$ per entrant per difficulty point". evScore log-scales it to
 * 0–100 so a $5,000 prize with 40 entrants (evRaw ~ 40) visibly beats a
 * $30,000 prize with 20,000 entrants (evRaw ~ 0.5).
 */
export const DEFAULT_PARTICIPANTS = 500; // conservative when unknown
export const EV_REF = 100; // $100/entrant/difficulty maps to ~100
export const NEW_WINDOW_DAYS = 7;

export function evRaw(prizeUsd: number, participants: number | null, difficulty: number): number {
  const p = participants === null || participants <= 0 ? DEFAULT_PARTICIPANTS : participants;
  return prizeUsd / Math.max(p, 1) / Math.max(difficulty, 1);
}

export function evScore(evRawValue: number): number {
  const score = (100 * Math.log10(1 + evRawValue)) / Math.log10(1 + EV_REF);
  return Math.round(Math.min(100, Math.max(0, score)) * 10) / 10;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function normalizeKey(title: string, organizer: string): string {
  return `${slugify(title)}|${slugify(organizer)}`;
}

export function makeId(source: string, title: string, organizer: string): string {
  return `${source}:${slugify(title)}-${slugify(organizer)}`.slice(0, 120);
}

/** Days (fractional) from `now` until an ISO deadline; null when none. */
export function daysUntil(deadline: string | null, now: Date = new Date()): number | null {
  if (!deadline) return null;
  return (new Date(deadline).getTime() - now.getTime()) / 86_400_000;
}

export function isEndingSoon(deadline: string | null, now: Date = new Date()): boolean {
  const d = daysUntil(deadline, now);
  return d !== null && d >= 0 && d <= 3;
}

export function isNew(firstSeen: string, now: Date = new Date()): boolean {
  return (now.getTime() - new Date(firstSeen).getTime()) / 86_400_000 <= NEW_WINDOW_DAYS;
}

/**
 * Deduplicate raw rows from all sources.
 * Same normalized (title, organizer) or same URL = one opportunity; the
 * merged row keeps every source that carried it.
 */
export function dedupe(rows: RawOpportunity[]): RawOpportunity[] {
  const byKey = new Map<string, RawOpportunity & { sources: string[] }>();
  const byUrl = new Map<string, RawOpportunity & { sources: string[] }>();
  for (const row of rows) {
    const key = normalizeKey(row.title, row.organizer);
    const existing = byKey.get(key) ?? byUrl.get(row.url);
    if (existing) {
      if (!existing.sources.includes(row.source)) existing.sources.push(row.source as never);
      // Prefer the row with a known deadline / participant count.
      if (existing.deadline === null && row.deadline !== null) existing.deadline = row.deadline;
      if (existing.participants === null && row.participants !== null) {
        existing.participants = row.participants;
      }
      byUrl.set(row.url, existing);
      continue;
    }
    const merged = { ...row, sources: [row.source] } as RawOpportunity & { sources: string[] };
    byKey.set(key, merged);
    byUrl.set(row.url, merged);
  }
  return [...byKey.values()].map(({ sources, ...row }) => ({
    ...row,
    // stash merged sources on a non-model field the caller re-attaches
    _mergedSources: sources,
  })) as RawOpportunity[];
}

export function toOpportunity(
  raw: RawOpportunity & { _mergedSources?: string[] },
  opts: { firstSeen: string; lastSeen: string; verdict: string; verdictSource: "llm" | "heuristic"; seeded: boolean },
): Opportunity {
  const rawEv = evRaw(raw.prizeUsd, raw.participants, raw.difficulty);
  return {
    id: makeId(raw.source, raw.title, raw.organizer),
    title: raw.title,
    organizer: raw.organizer,
    source: raw.source,
    sources: (opts.seeded ? [raw.source] : (raw._mergedSources as never) ?? [raw.source]) as never,
    url: raw.url,
    category: raw.category,
    prizeUsd: raw.prizeUsd,
    prizeNote: raw.prizeNote,
    participants: raw.participants,
    participantsKnown: raw.participants !== null,
    deadline: raw.deadline,
    difficulty: raw.difficulty,
    tags: raw.tags,
    firstSeen: opts.firstSeen,
    lastSeen: opts.lastSeen,
    isNew: isNew(opts.firstSeen, new Date(opts.lastSeen)),
    evRaw: Math.round(rawEv * 100) / 100,
    evScore: evScore(rawEv),
    verdict: opts.verdict,
    verdictSource: opts.verdictSource,
    seeded: opts.seeded,
  };
}

/** Rank: EV score desc, tie-break earliest deadline. */
export function rankOpportunities(opps: Opportunity[]): Opportunity[] {
  return [...opps].sort((a, b) => {
    if (b.evScore !== a.evScore) return b.evScore - a.evScore;
    if (a.deadline === null) return 1;
    if (b.deadline === null) return -1;
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });
}
