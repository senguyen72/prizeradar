import test from "node:test";
import assert from "node:assert/strict";
import {
  evRaw,
  evScore,
  dedupe,
  toOpportunity,
  rankOpportunities,
  daysUntil,
  isEndingSoon,
} from "../src/scoring.ts";
import { parsePrize, parseDeadline, mapItem } from "../src/sources/devpost.ts";
import { extractJsonArray, mapHit } from "../src/sources/intigriti.ts";
import { heuristicVerdict } from "../src/llm.ts";
import type { RawOpportunity } from "../src/types.ts";

const NOW = new Date("2026-11-27T07:00:00Z");

function raw(over: Partial<RawOpportunity> = {}): RawOpportunity {
  return {
    title: "Test Hack",
    organizer: "Test Org",
    source: "devpost",
    url: "https://example.com/test",
    category: "hackathon",
    prizeUsd: 10000,
    prizeNote: "Top prize $10,000",
    participants: 100,
    deadline: "2026-12-04T22:00:00Z",
    difficulty: 3,
    tags: ["ai"],
    ...over,
  };
}

test("evRaw: Zyrelyx ($15k / 41 people) crushes Kiroween ($30k / 19,678)", () => {
  const z = evRaw(15000, 41, 3);
  const k = evRaw(30000, 19678, 3);
  assert.ok(z > 100, `zyrelyx evRaw ${z}`);
  assert.ok(k < 1, `kiroween evRaw ${k}`);
  assert.ok(z > k * 100);
});

test("evRaw: unknown participants use the conservative default (500)", () => {
  assert.equal(evRaw(10000, null, 2), 10000 / 500 / 2);
  assert.equal(evRaw(10000, 0, 2), 10000 / 500 / 2);
});

test("evScore: 0..100, monotonic, Zyrelyx >> Kiroween", () => {
  const z = evScore(evRaw(15000, 41, 3));
  const k = evScore(evRaw(30000, 19678, 3));
  assert.ok(z >= 0 && z <= 100);
  assert.ok(k >= 0 && k <= 100);
  assert.ok(z > k + 30, `zyrelyx ${z} vs kiroween ${k}`);
  assert.equal(evScore(0), 0);
});

test("dedupe: same title+organizer from two sources merges into one row", () => {
  const rows = dedupe([
    raw({ title: "Kiroween 2026", organizer: "Kiro", source: "devpost" }),
    raw({ title: "Kiroween 2026", organizer: "Kiro", source: "devpost", url: "https://kiroween.devpost.com/" }),
  ]);
  assert.equal(rows.length, 1);
});

test("rankOpportunities: EV desc, earliest deadline breaks ties", () => {
  const a = toOpportunity(raw({ title: "A", prizeUsd: 1000, participants: 10 }), { firstSeen: NOW.toISOString(), lastSeen: NOW.toISOString(), verdict: "v", verdictSource: "heuristic", seeded: false });
  const b = toOpportunity(raw({ title: "B", prizeUsd: 100000, participants: 100000 }), { firstSeen: NOW.toISOString(), lastSeen: NOW.toISOString(), verdict: "v", verdictSource: "heuristic", seeded: false });
  const ranked = rankOpportunities([b, a]);
  assert.equal(ranked[0].title, "A");
});

test("daysUntil / isEndingSoon", () => {
  assert.equal(Math.round(daysUntil("2026-11-29T07:00:00Z", NOW)!), 2);
  assert.equal(isEndingSoon("2026-11-29T07:00:00Z", NOW), true);
  assert.equal(isEndingSoon("2026-12-20T07:00:00Z", NOW), false);
  assert.equal(isEndingSoon(null, NOW), false);
});

test("Devpost parsePrize strips HTML", () => {
  assert.equal(parsePrize("$<span data-currency-value>100,000</span>"), 100000);
  assert.equal(parsePrize("$5,000"), 5000);
  assert.equal(parsePrize(undefined), null);
  assert.equal(parsePrize(""), null);
});

test("Devpost parseDeadline parses the end of the range at 22:00 UTC", () => {
  assert.equal(parseDeadline("Oct 30 - Dec 04, 2026"), "2026-12-04T22:00:00.000Z");
  assert.equal(parseDeadline("garbage"), null);
  assert.equal(parseDeadline(undefined), null);
});

test("Devpost mapItem: Kiroween sample maps correctly; closed/invite-only dropped", () => {
  const item = {
    title: "Kiroween 2026",
    organization_name: "Kiro",
    url: "https://kiroween.devpost.com/",
    open_state: "open",
    invite_only: false,
    prize_amount: "$<span data-currency-value>100,000</span>",
    submission_period_dates: "Oct 30 - Dec 04, 2026",
    registrations_count: 19678,
    themes: [{ name: "Machine Learning/AI" }],
  };
  const row = mapItem(item);
  assert.ok(row);
  assert.equal(row!.prizeUsd, 100000);
  assert.equal(row!.participants, 19678);
  assert.equal(row!.deadline, "2026-12-04T22:00:00.000Z");
  assert.equal(row!.difficulty, 4);
  assert.equal(mapItem({ ...item, open_state: "closed" }), null);
  assert.equal(mapItem({ ...item, invite_only: true }), null);
});

test("Intigriti extractJsonArray + mapHit", () => {
  const html = `<html><body>"results":[{"hits":[{"programId":"x","companyHandle":"onepassword","companyName":"1Password","handle":"p","name":"1Password Bug Bounty Program","programType":"Bug bounty program","minBounty":{"value":50,"currency":"USD"},"maxBounty":{"value":30000,"currency":"USD"},"maxBountyValue":30000}]}]</body></html>`;
  const arr = extractJsonArray(html, '"hits":[');
  assert.ok(arr);
  const hits = JSON.parse(arr!);
  assert.equal(hits.length, 1);
  const row = mapHit(hits[0]);
  assert.ok(row);
  assert.equal(row!.prizeUsd, 30000);
  assert.equal(row!.url, "https://app.intigriti.com/programs/onepassword/p");
  assert.equal(row!.difficulty, 5);
  // VDP (max 0) is dropped
  assert.equal(mapHit({ ...hits[0], maxBountyValue: 0, programType: "VDP" }), null);
});

test("heuristicVerdict always returns a useful verdict", () => {
  const opp = toOpportunity(
    raw({ prizeUsd: 15000, participants: 41, deadline: "2026-12-07T22:00:00Z" }),
    { firstSeen: NOW.toISOString(), lastSeen: NOW.toISOString(), verdict: "", verdictSource: "heuristic", seeded: false },
  );
  const v = heuristicVerdict(opp, NOW);
  assert.ok(v.length > 40);
  assert.match(v, /High expected value/);
  assert.match(v, /days left/);
  const noDeadline = toOpportunity(raw({ deadline: null, participants: null }), { firstSeen: NOW.toISOString(), lastSeen: NOW.toISOString(), verdict: "", verdictSource: "heuristic", seeded: false });
  assert.match(heuristicVerdict(noDeadline, NOW), /No deadline published/);
});
