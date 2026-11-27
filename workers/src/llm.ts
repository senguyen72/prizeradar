import type { Opportunity } from "./types";

/**
 * LLM verdicts: OpenRouter free-tier, with a deterministic heuristic
 * fallback. Never throws — callers always get a verdict string.
 */

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
];

function heuristicVerdict(opp: Opportunity, now: Date = new Date()): string {
  const days =
    opp.deadline === null
      ? null
      : Math.round((new Date(opp.deadline).getTime() - now.getTime()) / 86_400_000);
  const perEntrant = opp.evRaw.toFixed(2);
  const deadlineBit =
    days === null
      ? "No deadline published — check the page before planning around it."
      : days < 0
        ? "Deadline has passed — skip unless the page says otherwise."
        : days <= 3
          ? `Only ${days} day${days === 1 ? "" : "s"} left — enter only if you can ship in time.`
          : `${days} days left — enough time to build properly.`;
  const valueBit =
    opp.evScore >= 60
      ? `High expected value ($${perEntrant}/entrant).`
      : opp.evScore >= 30
        ? `Decent expected value ($${perEntrant}/entrant).`
        : `Low expected value ($${perEntrant}/entrant) — crowded or small prize.`;
  const crowdBit = opp.participantsKnown
    ? ""
    : " Participant count is not published, so the score uses a conservative estimate.";
  return `${valueBit}${crowdBit} ${deadlineBit}`;
}

async function llmVerdict(apiKey: string, opp: Opportunity): Promise<string | null> {
  const prompt = [
    `Opportunity: ${opp.title} (${opp.organizer})`,
    `Type: ${opp.category}. Prize: $${opp.prizeUsd.toLocaleString()} (${opp.prizeNote}).`,
    `Participants: ${opp.participantsKnown ? opp.participants!.toLocaleString() : "unknown"}.`,
    `Deadline: ${opp.deadline ?? "not published"}. Difficulty (1-5): ${opp.difficulty}.`,
    `EV score: ${opp.evScore}/100 ($${opp.evRaw}/entrant).`,
    `Write 2-3 short lines for a solo prize hunter: why it is (or is not) worth`,
    `playing, and where the trap is. Be concrete and blunt. No hype, no emojis.`,
  ].join("\n");
  for (const model of MODELS) {
    try {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://github.com/senguyen72/prizeradar",
          "X-Title": "PrizeRadar",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
          max_tokens: 140,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (text && text.length > 20) return text.slice(0, 500);
    } catch {
      // try next model, then fall through to heuristic
    }
  }
  return null;
}

export async function verdictFor(
  apiKey: string | undefined,
  opp: Opportunity,
): Promise<{ verdict: string; source: "llm" | "heuristic" }> {
  if (apiKey) {
    const text = await llmVerdict(apiKey, opp);
    if (text) return { verdict: text, source: "llm" };
  }
  return { verdict: heuristicVerdict(opp), source: "heuristic" };
}

export { heuristicVerdict };
