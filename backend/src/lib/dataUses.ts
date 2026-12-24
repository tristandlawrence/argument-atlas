import { APIError } from "better-auth/api";

// What each person lets us use their details for, chosen on the sign-up and
// account pages. The format is written by frontend/src/lib/dataUses.ts:
// {"on":"2026-12-24","uses":["analysis"],"except":{"religion":[]}}
const USES = ["content", "analysis", "impartial", "commercial", "party"] as const;
export type DataUse = (typeof USES)[number];

// Everything found from an address is one choice.
const WHERE = new Set([
  "postcode", "state", "federalElectorate", "stateElectorate", "upperHouseElectorate", "council", "ward", "neighbourhood", "region", "remoteness",
]);

// The Privacy Act counts these as sensitive information, so each needs its own
// consent, and a use allowed for everything else doesn't extend to them.
export const SENSITIVE: readonly string[] = ["federalVote2025", "leftRight", "religion", "indigenousStatus", "unionMember"];

type UseChoices = { on: string; uses: DataUse[]; except: Record<string, DataUse[]> };

const areUses = (value: unknown): value is DataUse[] => Array.isArray(value) && value.every((use) => (USES as readonly unknown[]).includes(use));

function read(saved: string): UseChoices | null {
  try {
    const choices = JSON.parse(saved);
    const { except } = choices;
    const valid = areUses(choices.uses) && except && typeof except === "object" && !Array.isArray(except) && Object.values(except).every(areUses);
    return valid ? choices : null;
  } catch {
    return null;
  }
}

/** Whether this person agreed to this detail being used this way. Anything unclear is a no. */
export function allowsUse(saved: string | null, detail: string, use: DataUse): boolean {
  const choices = saved ? read(saved) : null;
  if (!choices) return false;
  const key = WHERE.has(detail) ? "where" : detail;
  if (Object.hasOwn(choices.except, key)) return choices.except[key].includes(use);
  return !SENSITIVE.includes(key) && choices.uses.includes(use);
}

export function checkDataUses(user: Record<string, unknown>) {
  if (user.dataUses && (String(user.dataUses).length > 2000 || !read(String(user.dataUses)))) {
    throw new APIError("BAD_REQUEST", { message: "Those choices couldn’t be read. Reload the page and try again." });
  }
}
