import type { RawOpportunity } from "../types";

/**
 * Intigriti adapter — parses the Algolia hits embedded in the SSR HTML of
 * https://www.intigriti.com/researchers/bug-bounty-programs
 * (Next.js page; the hits array is plain JSON in the HTML payload).
 * Verified 27/11/2026: 24 hits on page 0, 7 bug-bounty programs with
 * maxBountyValue > 0. Pagination is client-side Algolia state, so only
 * the first 24 programs are visible — that is a known v1 limit.
 * If the page structure changes, this throws and the refresh falls back
 * to the seed list instead of crashing.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const PAGE_URL = "https://www.intigriti.com/researchers/bug-bounty-programs";

interface AlgoliaHit {
  programId?: string;
  companyHandle?: string;
  companyName?: string;
  handle?: string;
  name?: string;
  description?: string;
  industryName?: string;
  programType?: string;
  minBounty?: { value?: number; currency?: string };
  maxBounty?: { value?: number; currency?: string };
  maxBountyValue?: number;
}

/** Extract a JSON array starting at `marker` (e.g. '"hits":[') with balanced brackets. */
export function extractJsonArray(html: string, marker: string): string | null {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  const start = html.indexOf("[", i);
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let k = start; k < html.length; k++) {
    const ch = html[k];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "[") depth++;
    else if (ch === "]") {
      depth--;
      if (depth === 0) return html.slice(start, k + 1);
    }
  }
  return null;
}

export function mapHit(hit: AlgoliaHit): RawOpportunity | null {
  const max = hit.maxBountyValue ?? hit.maxBounty?.value ?? 0;
  if (hit.programType !== "Bug bounty program" || max <= 0) return null;
  if (!hit.name || !hit.companyHandle || !hit.handle) return null;
  const min = hit.minBounty?.value ?? 0;
  return {
    title: hit.name.trim(),
    organizer: (hit.companyName ?? hit.companyHandle).trim(),
    source: "intigriti",
    url: `https://app.intigriti.com/programs/${hit.companyHandle}/${hit.handle}`,
    category: "bounty",
    prizeUsd: max,
    prizeNote: `Bounty $${min.toLocaleString()}–$${max.toLocaleString()}`,
    participants: null,
    deadline: null,
    difficulty: max >= 20_000 ? 5 : max >= 5_000 ? 4 : 3,
    tags: ["bug-bounty", ...(hit.industryName ? [hit.industryName.toLowerCase()] : [])],
  };
}

export async function fetchIntigriti(): Promise<RawOpportunity[]> {
  const res = await fetch(PAGE_URL, {
    headers: { "User-Agent": UA, Accept: "text/html" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Intigriti page HTTP ${res.status}`);
  const html = await res.text();
  const raw = extractJsonArray(html, '"hits":[');
  if (!raw) throw new Error("Intigriti: Algolia hits array not found in HTML");
  const hits = JSON.parse(raw) as AlgoliaHit[];
  const rows: RawOpportunity[] = [];
  for (const hit of hits) {
    const row = mapHit(hit);
    if (row) rows.push(row);
  }
  if (rows.length === 0) throw new Error("Intigriti: 0 bounty programs parsed");
  return rows;
}
