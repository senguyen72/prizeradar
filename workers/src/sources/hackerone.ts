import type { RawOpportunity } from "../types";

/**
 * HackerOne Hacktivity adapter — NOT IMPLEMENTED in v1, by evidence.
 * Verified 27/11/2026: /hacktivity is a React SPA shell (no data in HTML),
 * overview.json -> 406, no public REST/GraphQL endpoint exists, and the
 * official API (api.hackerone.com/v1) requires a HackerOne API token
 * (HTTP Basic auth). HackerOne programs are still covered by the seed list
 * (PayPal, Shopify) until Se creates an API token and we add Basic auth.
 *
 * This adapter THROWS (instead of returning []) so the refresh treats
 * the source as failed and falls back to its seed rows, flagged
 * seeded:true / stale:true on the dashboard.
 */
export async function fetchHackerOne(): Promise<RawOpportunity[]> {
  throw new Error("HackerOne Hacktivity is not fetchable anonymously (SPA + 406); needs API token");
}
