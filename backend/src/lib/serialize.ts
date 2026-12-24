const STRENGTH_WEIGHT: Record<string, number> = { DECISIVE: 7, RELEVANT: 4, TANGENTIAL: 2 };
const STRENGTH_OPACITY: Record<string, number> = { DECISIVE: 1, RELEVANT: 0.65, TANGENTIAL: 0.4 };
const STRENGTH_ORDER = ["DECISIVE", "RELEVANT", "TANGENTIAL"] as const;
const STRENGTH_RANK: Record<string, number> = { DECISIVE: 0, RELEVANT: 1, TANGENTIAL: 2 };

export function strengthMark(strength: string) {
  return { weight: STRENGTH_WEIGHT[strength] ?? 2, opacity: STRENGTH_OPACITY[strength] ?? 0.4 };
}

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : null;
}

/**
 * Until this many people have answered, only the number of them leaves the server, because the results of a few people
 * can show what one of them said. The same number is in frontend/src/lib/types.ts, for the wording.
 */
export const MIN_RATERS = 5;

type ClaimVoteLike = { agree: number; wellConstructed: number };
type VoiceVoteLike = { agree: boolean; wellConstructed: boolean; newArgument: boolean | null };

/** Both questions about a claim are answered from 1 to 5. The top two count as yes, the bottom two as no, and 3 as neither. */
export const SCALE = 5;
export const isYes = (score: number) => score >= 4;

export function isScore(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= SCALE;
}

export function voteStats(votes: ClaimVoteLike[]) {
  const raterCount = votes.length;
  if (raterCount < MIN_RATERS) return { raterCount, agreePct: null, wellConstructedPct: null, positions: [] };
  // How many people gave each pair of answers, which is everything the graph shows and nothing about who they are.
  const counts = new Map<string, { agree: number; well: number; count: number }>();
  for (const v of votes) {
    const key = `${v.agree},${v.wellConstructed}`;
    const at = counts.get(key) ?? { agree: v.agree, well: v.wellConstructed, count: 0 };
    at.count += 1;
    counts.set(key, at);
  }
  return {
    raterCount,
    agreePct: pct(votes.filter((v) => isYes(v.agree)).length, raterCount),
    wellConstructedPct: pct(votes.filter((v) => isYes(v.wellConstructed)).length, raterCount),
    positions: [...counts.values()].sort((a, b) => a.agree - b.agree || a.well - b.well),
  };
}

type StrengthVoteLike = { value: string };

export function strengthDistribution(strengthVotes: StrengthVoteLike[]) {
  const total = strengthVotes.length;
  const hidden = total > 0 && total < MIN_RATERS;
  const counts: Record<string, number> = { DECISIVE: 0, RELEVANT: 0, TANGENTIAL: 0 };
  for (const v of strengthVotes) counts[v.value] = (counts[v.value] ?? 0) + 1;
  return STRENGTH_ORDER.map((value) => ({
    value,
    label: value.charAt(0) + value.slice(1).toLowerCase(),
    count: hidden ? null : counts[value],
    pct: hidden ? null : pct(counts[value], total),
    weight: STRENGTH_WEIGHT[value],
  }));
}

const STRENGTH_DEFINITIONS: Record<string, { supports: string; contradicts: string }> = {
  DECISIVE: {
    supports: "The parent claim largely stands or falls on this one.",
    contradicts: "It defeats the parent claim if accepted.",
  },
  RELEVANT: {
    supports: "It adds real weight, but the parent claim survives without it.",
    contradicts: "It counts against the parent claim without settling it.",
  },
  TANGENTIAL: {
    supports: "True perhaps, but it does little work for this claim.",
    contradicts: "True perhaps, but it does not land against this claim.",
  },
};

export function strengthDefinition(value: string, relation: string) {
  const def = STRENGTH_DEFINITIONS[value];
  return relation === "SUPPORTS" ? def.supports : def.contradicts;
}

type ClaimSummaryInput = {
  id: string;
  slug: string;
  title: string;
  oneLiner: string;
  body: string;
  type: string;
  evidenceStrength: string;
  tags: string[];
  votes: ClaimVoteLike[];
  arguedBy: Array<{
    relation: string;
    statedStrength: string;
    fromClaim: { title: string };
  }>;
};

export function claimSummary(claim: ClaimSummaryInput) {
  const stats = voteStats(claim.votes);
  const ownArguments = [...claim.arguedBy]
    .sort((a, b) => STRENGTH_RANK[a.statedStrength] - STRENGTH_RANK[b.statedStrength])
    .slice(0, 3)
    .map((c) => ({
      relation: c.relation,
      label: c.relation === "SUPPORTS" ? "FOR" : "AGAINST",
      text: c.fromClaim.title,
      ...strengthMark(c.statedStrength),
    }));

  return {
    id: claim.id,
    slug: claim.slug,
    title: claim.title,
    oneLiner: claim.oneLiner,
    body: claim.body,
    type: claim.type,
    evidenceStrength: claim.evidenceStrength,
    tags: claim.tags,
    ...stats,
    ownArguments,
  };
}

export function ageLabel(createdAt: Date) {
  const days = Math.floor((Date.now() - createdAt.getTime()) / 86400000);
  if (days < 1) return "today";
  if (days < 31) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30.4);
  if (months < 24) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

export function capitalize(word: string) {
  return word.charAt(0) + word.slice(1).toLowerCase();
}

// --- voices -------------------------------------------------------------------
// A voice is rated on the same two signals as a claim, but with yes or no, so
// it sits on the claim's own plot at the share of people who said yes to each,
// and only once enough people have rated it.

type VoiceLike = {
  id: string;
  title: string;
  outlet: string;
  author: string | null;
  url: string;
  kind: string;
  stance: string;
  publishedOn: Date | null;
  adds: string | null;
  isNew: boolean;
  group: { slug: string; name: string; kind: string; color: string | null } | null;
  votes: VoiceVoteLike[];
};

/** The third question is optional, so its share is of the people who answered it. */
export function articleStats(votes: VoiceVoteLike[]) {
  const answered = votes.filter((v) => v.newArgument !== null);
  const share = (yes: number, of: number) => (of >= MIN_RATERS ? pct(yes, of) : null);
  return {
    raterCount: votes.length,
    agreePct: share(votes.filter((v) => v.agree).length, votes.length),
    wellConstructedPct: share(votes.filter((v) => v.wellConstructed).length, votes.length),
    newArgumentCount: answered.length,
    newArgumentPct: share(answered.filter((v) => v.newArgument).length, answered.length),
  };
}

function clampPct(n: number) {
  return Math.min(95, Math.max(5, n));
}

export function voiceSummary(v: VoiceLike) {
  const stats = articleStats(v.votes);
  return {
    id: v.id,
    title: v.title,
    outlet: v.outlet,
    author: v.author,
    url: v.url,
    kind: v.kind,
    stance: v.stance,
    publishedOn: v.publishedOn,
    adds: v.adds,
    isNew: v.isNew,
    group: v.group,
    ...stats,
    // Clamped a few percent inside the edges so a 0% or 100% ring is not clipped.
    plot:
      stats.agreePct !== null && stats.wellConstructedPct !== null
        ? { left: clampPct(stats.agreePct), top: clampPct(100 - stats.wellConstructedPct) }
        : null,
  };
}

// --- connection challenges ----------------------------------------------------

export function challengeCounts(challenges: { kind: string }[]) {
  const total = challenges.length;
  if (total > 0 && total < MIN_RATERS) return { notRelevant: null, wrongDirection: null, total };
  const notRelevant = challenges.filter((c) => c.kind === "NOT_RELEVANT").length;
  const wrongDirection = challenges.filter((c) => c.kind === "WRONG_DIRECTION").length;
  return { notRelevant, wrongDirection, total };
}

// --- currently contentious ----------------------------------------------------
// A dated editorial mark, not a permanent flag. After REVIEW_AFTER_DAYS it is
// shown as due for review rather than as current.

const REVIEW_AFTER_DAYS = 90;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function contentiousStatus(asOf: Date | null) {
  if (!asOf) return null;
  const ageDays = (Date.now() - asOf.getTime()) / 86400000;
  return {
    asOf,
    label: `${MONTHS[asOf.getMonth()]} ${asOf.getFullYear()}`,
    reviewDue: ageDays > REVIEW_AFTER_DAYS,
  };
}

// --- where a debate is in its life ---------------------------------------------
// The review date follows an event, such as a vote or a start date. Once it has
// passed, the debate says it is due for a check instead of looking up to date.

export function stageStatus(c: { stage: string | null; stageNote?: string | null; reviewOn: Date | null }) {
  if (!c.stage) return null;
  return { stage: c.stage, note: c.stageNote ?? null, reviewOn: c.reviewOn, reviewDue: !!c.reviewOn && c.reviewOn.getTime() < Date.now() };
}
