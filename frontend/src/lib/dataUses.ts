/**
 * What someone lets us use their details for. Nothing is allowed until they
 * choose it. Their choice covers every detail, apart from any they set
 * differently and the sensitive ones, which are off until allowed one by one. backend/src/lib/dataUses.ts reads and enforces the same format.
 */
export const DATA_USES = [
  { key: "content", label: "Showing me content", note: "Debates, news and candidates for where I live and what affects me. Never advertising." },
  { key: "analysis", label: "Site analysis", note: "Comparing how different groups see an argument, on this site." },
  { key: "impartial", label: "Impartial research", note: "Universities, public bodies and non-partisan groups." },
  { key: "commercial", label: "Commercial research", note: "Companies, such as market researchers." },
  { key: "party", label: "Political party research", note: "Parties, candidates and campaigns. They can’t use this to contact you or choose what you see." },
] as const;
export type DataUse = (typeof DATA_USES)[number]["key"];
export const ALL_USES = DATA_USES.map((u) => u.key);

export type UseChoices = { uses: DataUse[]; except: Record<string, DataUse[]> };

export function readUses(saved: string): UseChoices {
  if (!saved) return { uses: [], except: {} };
  const { uses, except } = JSON.parse(saved) as UseChoices;
  return { uses, except };
}

/** Kept with the date they chose, as a record of what they agreed to. */
export function writeUses({ uses, except }: UseChoices): string {
  if (!uses.length && !Object.keys(except).length) return "";
  return JSON.stringify({ on: new Date().toISOString().slice(0, 10), uses, except });
}
