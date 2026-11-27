export type SourceId = "devpost" | "hackerone" | "intigriti";
export type Category = "hackathon" | "bounty" | "grant";

export interface Opportunity {
  id: string;
  title: string;
  organizer: string;
  source: SourceId;
  sources: SourceId[];
  url: string;
  category: Category;
  prizeUsd: number;
  prizeNote: string;
  participants: number | null;
  participantsKnown: boolean;
  deadline: string | null; // ISO 8601
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  firstSeen: string; // ISO
  lastSeen: string; // ISO
  isNew: boolean;
  evRaw: number;
  evScore: number; // 0-100
  verdict: string;
  verdictSource: "llm" | "heuristic";
  seeded: boolean; // true when the row comes from the static seed list
  stale?: boolean; // true when its source failed the last refresh
}

export interface RawOpportunity {
  title: string;
  organizer: string;
  source: SourceId;
  url: string;
  category: Category;
  prizeUsd: number;
  prizeNote: string;
  participants: number | null;
  deadline: string | null;
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
}

export interface Snapshot {
  generatedAt: string;
  opportunities: Opportunity[];
  meta: {
    perSource: Record<SourceId, { ok: boolean; count: number; error?: string }>;
  };
}

export interface Env {
  ASSETS: Fetcher;
  SNAPSHOT_STORE: DurableObjectNamespace;
  OPENROUTER_API_KEY?: string;
}
