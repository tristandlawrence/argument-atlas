import { prisma } from "./prisma.ts";
import { allowsUse } from "./dataUses.ts";
import { isYes } from "./serialize.ts";

const MIN_GROUP_SIZE = 20;

const DIMENSIONS = ["gender", "ageRange", "educationLevel", "relationshipStatus", "state"] as const;
export type DemographicDimension = (typeof DIMENSIONS)[number];

export function isDemographicDimension(value: string): value is DemographicDimension {
  return (DIMENSIONS as readonly string[]).includes(value);
}

// Enforces the aggregate-only privacy rule: individual votes are never
// joined to a person's demographic profile in an API response. Groups
// smaller than MIN_GROUP_SIZE are dropped entirely rather than shown with
// a small, potentially re-identifying count — the same suppression
// approach public pollsters use for small cross-tab cells. The claim's
// overall result is public, so whoever is left out can be worked out by
// subtracting the groups shown; if that is fewer than MIN_GROUP_SIZE people,
// the smallest group shown is left out too.
export async function claimVoteDemographicBreakdown(claimId: string, dimension: DemographicDimension) {
  const votes = await prisma.claimVote.findMany({
    where: { claimId },
    select: { voterId: true, agree: true, wellConstructed: true },
  });

  const userIds = votes.map((v) => v.voterId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, dataUses: true, [dimension]: true },
  });
  // Only people who allow this detail to be used for site analysis count, towards the minimum too.
  const dimensionByUserId = new Map(
    users
      .filter((u) => allowsUse(u.dataUses as unknown as string | null, dimension, "analysis"))
      .map((u) => [u.id, (u as Record<string, unknown>)[dimension] as string | null])
  );

  const groups = new Map<string, { total: number; agree: number; wellConstructed: number }>();
  for (const vote of votes) {
    const value = dimensionByUserId.get(vote.voterId);
    if (!value) continue; // anonymous voters, unset profile fields and details not allowed for this use carry no demographic signal
    const group = groups.get(value) ?? { total: 0, agree: 0, wellConstructed: 0 };
    group.total += 1;
    if (isYes(vote.agree)) group.agree += 1;
    if (isYes(vote.wellConstructed)) group.wellConstructed += 1;
    groups.set(value, group);
  }

  const shown = [...groups.entries()].filter(([, g]) => g.total >= MIN_GROUP_SIZE).sort(([, a], [, b]) => b.total - a.total);
  const leftOut = votes.length - shown.reduce((n, [, g]) => n + g.total, 0);
  if (leftOut > 0 && leftOut < MIN_GROUP_SIZE) shown.pop();

  return shown.map(([value, g]) => ({
    value,
    raterCount: g.total,
    agreePct: Math.round((g.agree / g.total) * 100),
    wellConstructedPct: Math.round((g.wellConstructed / g.total) * 100),
  }));
}
