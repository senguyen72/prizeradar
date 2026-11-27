import type { RawOpportunity } from "../types";

/**
 * Honest seed list — used ONLY when a live source fails to fetch.
 * Every row is a real, public opportunity verified by hand on 27/11/2026;
 * rows from this list are flagged `seeded: true` and shown with a
 * "seed data" tag in the dashboard. Live fetchers replace/augment this
 * list on every successful refresh.
 *
 * Figures come from the project's own research file
 * (drive_puzzle/recon/prize-channels-list.md) and the official Devpost
 * pages linked in the hackathon plan.
 */
export const SEED_OPPORTUNITIES: RawOpportunity[] = [
  {
    title: "Kiroween 2026",
    organizer: "Kiro (AWS)",
    source: "devpost",
    url: "https://kiroween.devpost.com/",
    category: "hackathon",
    prizeUsd: 30000,
    prizeNote: "1st $30,000 · pool $100,000+ · category $5,000",
    participants: 19678,
    deadline: "2026-12-04T22:00:00Z",
    difficulty: 3,
    tags: ["ai-agent", "kiro", "devpost"],
  },
  {
    title: "Zyrelyx Global AI Hackathon",
    organizer: "Zyrelyx",
    source: "devpost",
    url: "https://zyrelyx-global-ai-hackathon.devpost.com/",
    category: "hackathon",
    prizeUsd: 15000,
    prizeNote: "$15,000 winner-take-all",
    participants: 41,
    deadline: "2026-12-07T22:00:00Z",
    difficulty: 3,
    tags: ["ai-agent", "devpost"],
  },
  {
    title: "AI Alignment Hackathon (Brazil, online track)",
    organizer: "AI Alignment Foundation",
    source: "devpost",
    url: "https://www.aialignmentfoundation.org/hackathons/brazil-alignment-2026/register?join=brazil",
    category: "hackathon",
    prizeUsd: 1000,
    prizeNote: "Online pool $2,000 · 1st $1,000",
    participants: null,
    deadline: "2026-12-12T04:00:00Z",
    difficulty: 4,
    tags: ["ai-safety", "eval"],
  },
  {
    title: "HackerRank Orchestrate — Holiday Edition",
    organizer: "HackerRank",
    source: "devpost",
    url: "https://www.hackerrank.com/hackerrank-orchestrate-december26",
    category: "hackathon",
    prizeUsd: 1200,
    prizeNote: "1st: Claude Max + Codex Pro 6 months (worth $1,200, NOT cash)",
    participants: null,
    deadline: "2026-12-13T12:30:00Z",
    difficulty: 3,
    tags: ["ai-agent", "24h"],
  },
  {
    title: "PayPal — Bug Bounty Program",
    organizer: "PayPal",
    source: "hackerone",
    url: "https://hackerone.com/paypal",
    category: "bounty",
    prizeUsd: 30000,
    prizeNote: "Critical $20,000–$30,000 · min $50",
    participants: null,
    deadline: null,
    difficulty: 5,
    tags: ["bug-bounty", "payments"],
  },
  {
    title: "1Password — Bug Bounty Program",
    organizer: "1Password",
    source: "intigriti",
    url: "https://app.intigriti.com/programs/onepassword/1passwordbugbountyprogram/detail",
    category: "bounty",
    prizeUsd: 30000,
    prizeNote: "Exceptional $15,000–$30,000 · min $50",
    participants: null,
    deadline: null,
    difficulty: 5,
    tags: ["bug-bounty", "security"],
  },
  {
    title: "Adobe — Public Bug Bounty Program",
    organizer: "Adobe",
    source: "intigriti",
    url: "https://app.intigriti.com/researcher/programs/adobe/adobepublic/detail",
    category: "bounty",
    prizeUsd: 15000,
    prizeNote: "Up to $15,000 · Tier 1 Exceptional $10,000–$15,000",
    participants: null,
    deadline: null,
    difficulty: 4,
    tags: ["bug-bounty"],
  },
  {
    title: "Shopify — Bug Bounty Program",
    organizer: "Shopify",
    source: "hackerone",
    url: "https://hackerone.com/shopify",
    category: "bounty",
    prizeUsd: 200000,
    prizeNote: "Critical up to $200,000 · avg $124,729",
    participants: null,
    deadline: null,
    difficulty: 5,
    tags: ["bug-bounty", "ecommerce"],
  },
];
