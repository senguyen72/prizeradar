import type { RawOpportunity } from "../types";

/**
 * Devpost adapter — public internal JSON endpoint (no auth, no key).
 * Verified 27/11/2026: GET https://devpost.com/api/hackathons?page=N
 * returns { hackathons: [...], meta: { total_count, per_page: 9 } }.
 * Caveats (undocumented endpoint): prize_amount is an HTML string
 * ("$<span data-currency-value>100,000</span>"), the deadline is only a
 * human string ("Oct 30 - Dec 04, 2026"). Both are parsed defensively;
 * rows we cannot parse are skipped, never crash the refresh.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

const PAGES = 2; // 18 hackathons per refresh — never sweep all 14k

interface DevpostItem {
  title?: string;
  organization_name?: string;
  url?: string;
  open_state?: string;
  invite_only?: boolean;
  prize_amount?: string;
  submission_period_dates?: string;
  registrations_count?: number;
  themes?: { name?: string }[];
}

export function parsePrize(html: string | undefined): number | null {
  if (!html) return null;
  const text = html.replace(/<[^>]*>/g, "").replace(/[$,\s]/g, "");
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** "Oct 30 - Dec 04, 2026" -> end date at 22:00 UTC (14:00 PT). */
export function parseDeadline(dates: string | undefined): string | null {
  if (!dates) return null;
  const m = dates.match(/-\s*([A-Za-z]{3})\s+(\d{1,2}),\s*(\d{4})/);
  if (!m) return null;
  const d = new Date(`${m[1]} ${m[2]}, ${m[3]} 22:00:00 UTC`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function difficultyFor(registrations: number | undefined, prize: number): 1 | 2 | 3 | 4 | 5 {
  if (registrations !== undefined && registrations > 10_000) return 4;
  if (registrations !== undefined && registrations > 1_000) return 3;
  if (prize >= 20_000) return 3;
  return 2;
}

export function mapItem(item: DevpostItem): RawOpportunity | null {
  const prize = parsePrize(item.prize_amount);
  if (!item.title || !item.url || prize === null) return null;
  if (item.open_state !== "open" || item.invite_only) return null;
  return {
    title: item.title.trim(),
    organizer: (item.organization_name ?? "Devpost").trim(),
    source: "devpost",
    url: item.url,
    category: "hackathon",
    prizeUsd: prize,
    prizeNote: `Top prize $${prize.toLocaleString()}`,
    participants: typeof item.registrations_count === "number" ? item.registrations_count : null,
    deadline: parseDeadline(item.submission_period_dates),
    difficulty: difficultyFor(item.registrations_count, prize),
    tags: (item.themes ?? []).map((t) => (t.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-")).filter(Boolean).slice(0, 5),
  };
}

export async function fetchDevpost(): Promise<RawOpportunity[]> {
  const rows: RawOpportunity[] = [];
  for (let page = 1; page <= PAGES; page++) {
    const res = await fetch(`https://devpost.com/api/hackathons?page=${page}`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Devpost API HTTP ${res.status} (page ${page})`);
    const json = (await res.json()) as { hackathons?: DevpostItem[] };
    for (const item of json.hackathons ?? []) {
      const row = mapItem(item);
      if (row) rows.push(row);
    }
  }
  return rows;
}
