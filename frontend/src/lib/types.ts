export type ClaimType = "FACT" | "OPINION" | "VALUE" | "PROPOSAL";
export type EvidenceStrength = "NONE" | "WEAK" | "MODERATE" | "STRONG";
export type ConnectionRelation = "SUPPORTS" | "CONTRADICTS";
export type ConnectionStrength = "TANGENTIAL" | "RELEVANT" | "DECISIVE";

/** An answer to either question about a claim, from 1 (strongly no) to 5 (strongly yes). */
export type Score = 1 | 2 | 3 | 4 | 5;

/** How many people gave a claim this pair of answers. */
export type Position = { agree: number; well: number; count: number };

/** The server sends results only once this many people have rated something. Before that it sends just how many have. */
export const MIN_RATERS = 5;

export type VoteStats = {
  raterCount: number;
  agreePct: number | null;
  wellConstructedPct: number | null;
  positions: Position[];
};

export type OwnArgument = {
  relation: ConnectionRelation;
  label: "FOR" | "AGAINST";
  text: string;
  weight: number;
  opacity: number;
};

export type ClaimSummary = {
  id: string;
  slug: string;
  title: string;
  oneLiner: string;
  body: string;
  type: ClaimType;
  evidenceStrength: EvidenceStrength;
  tags: string[];
  raterCount: number;
  agreePct: number | null;
  wellConstructedPct: number | null;
  positions: Position[];
  ownArguments: OwnArgument[];
};

export type StrengthDistributionEntry = {
  value: ConnectionStrength;
  label: string;
  /** Null while fewer than MIN_RATERS people have voted. */
  count: number | null;
  pct: number | null;
  weight: number;
};

export type ChallengeKind = "NOT_RELEVANT" | "WRONG_DIRECTION";

/** Which kind is null while fewer than MIN_RATERS people have challenged. */
export type ChallengeCounts = { notRelevant: number | null; wrongDirection: number | null; total: number };

export type VoiceStance = "SUPPORTS" | "CONTRADICTS" | "MIXED";

export type Voice = {
  id: string;
  title: string;
  outlet: string;
  author: string | null;
  url: string;
  kind: string;
  stance: VoiceStance;
  raterCount: number;
  agreePct: number | null;
  wellConstructedPct: number | null;
  plot: { left: number; top: number } | null;
};

export type ConnectionRow = {
  connectionId: string;
  relation: ConnectionRelation;
  statedStrength: ConnectionStrength;
  /** Dated editorial mark: where the parent debate currently turns. Null when not marked. */
  contentious: { asOf: string; label: string; reviewDue: boolean } | null;
  challenges: ChallengeCounts;
  weight: number;
  opacity: number;
  otherClaim: { id: string; slug: string; title: string };
  crossDebate?: boolean;
  contextLabel?: string;
  raterCount?: number;
  claimItself: ClaimSummary;
  relationSentence: string;
  strengthRaterCount: number;
  strengthDistribution: StrengthDistributionEntry[];
  strengthDefinitions: { decisive: string; relevant: string; tangential: string };
};

export type Revision = {
  id: string;
  authorName: string;
  summary: string;
  pending: boolean;
  createdAt: string;
  snapshot: Record<string, unknown>;
};

export type ClaimDetail = {
  id: string;
  slug: string;
  title: string;
  oneLiner: string;
  body: string;
  type: ClaimType;
  evidenceStrength: EvidenceStrength;
  tags: string[];
  contextBackground: string;
  contextDisagreement: string;
  contested: { reason: string; since: string; until: string } | null;
  ageLabel: string;
  timeline: { label: string; text: string }[];
  evidenceItems: { id: string; type: string; citation: string; url: string | null }[];
  stats: {
    revisionCount: number;
    revisionAuthorCount: number;
    connectionCount: number;
    evidenceCount: number;
    crossDebateUsedInCount: number;
  };
  votes: VoteStats;
  voices: Voice[];
  usedIn: ConnectionRow[];
  supports: ConnectionRow[];
  contradicts: ConnectionRow[];
  revisions: Revision[];
};

export type ClaimListItem = {
  id: string;
  slug: string;
  title: string;
  oneLiner: string;
  type: ClaimType;
  tags: string[];
  evidenceStrength: EvidenceStrength;
  contestedAt: string | null;
  createdAt: string;
  raterCount: number;
  agreePct: number | null;
  wellConstructedPct: number | null;
  positions: Position[];
  supportsCount: number;
  contradictsCount: number;
  usedInCount: number;
  voiceCount: number;
  isRoot: boolean;
  /** This claim is itself the marked question beneath some parent. */
  isTurningPoint: boolean;
  /** The child connection currently marked contentious, if any. */
  turnsOn: { slug: string; title: string; raterCount: number; reviewDue: boolean } | null;
};

/**
 * Whether a debate's "turns on" line is confident enough to show in lists.
 * Phase 0 heuristic: the mark is current and the question has a few raters.
 * Phase 2 replaces this with the derived contentious signal.
 */
export const TURNS_ON_MIN_RATERS = 5;
export function showTurnsOn(c: ClaimListItem) {
  return !!c.turnsOn && !c.turnsOn.reviewDue && c.turnsOn.raterCount >= TURNS_ON_MIN_RATERS;
}

export type Quadrant = "COMPELLING" | "STEELMAN" | "PARTISAN" | "WEAK" | "UNRATED";

type Rated = { positions: Position[] };

/** How far people lean to yes on one question, from -1 (all no) to 1 (all yes). A 3 leans neither way. */
function lean(c: Rated, answer: "agree" | "well") {
  const total = c.positions.reduce((n, p) => n + p.count, 0);
  return c.positions.reduce((n, p) => n + Math.sign(p[answer] - 3) * p.count, 0) / total;
}

/** The quarter of the graph that a claim's raters lean towards, or UNRATED until it has enough of them to show. */
export function quadrantOf(c: Rated): Quadrant {
  if (c.positions.length === 0) return "UNRATED";
  const agree = lean(c, "agree") >= 0;
  if (lean(c, "well") >= 0) return agree ? "COMPELLING" : "STEELMAN";
  return agree ? "PARTISAN" : "WEAK";
}

/** Within this lean on either question, a claim is only "somewhat" what its quarter says: 60 to 40 is close. */
const CLOSE = 0.2;

export function isClose(c: Rated) {
  // Floating point would otherwise put exactly 60 to 40 on the wrong side.
  return c.positions.length > 0 && Math.min(Math.abs(lean(c, "agree")), Math.abs(lean(c, "well"))) <= CLOSE + 1e-9;
}

export type GraphNode = {
  id: string;
  slug: string;
  title: string;
  type: ClaimType;
  tags: string[];
  raterCount: number;
  arguedByCount: number;
  usedInCount: number;
  isRoot: boolean;
};

export type GraphEdge = {
  id: string;
  from: string;
  to: string;
  relation: ConnectionRelation;
  strength: ConnectionStrength;
  contentious: boolean;
};

export type GraphData = { nodes: GraphNode[]; edges: GraphEdge[] };
