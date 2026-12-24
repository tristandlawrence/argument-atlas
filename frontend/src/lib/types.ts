export type ClaimType = "FACT" | "OPINION" | "VALUE" | "PROPOSAL";
export type EvidenceStrength = "NONE" | "WEAK" | "MODERATE" | "STRONG";
export type ConnectionRelation = "SUPPORTS" | "CONTRADICTS";
/** Where a claim is about. Choosing Australia includes its states. */
export type Place =
  | "WORLD"
  | "AUSTRALIA"
  | "NEW_SOUTH_WALES"
  | "VICTORIA"
  | "QUEENSLAND"
  | "WESTERN_AUSTRALIA"
  | "SOUTH_AUSTRALIA"
  | "TASMANIA"
  | "AUSTRALIAN_CAPITAL_TERRITORY"
  | "NORTHERN_TERRITORY"
  | "UNITED_STATES";

/** Where a debate is in its life. Only debates have one. */
export type Stage = { stage: "OPEN" | "DECIDING" | "DECIDED" | "ARCHIVED"; note: string | null; reviewOn: string | null; reviewDue: boolean };

export type ProposalStatus = "PROPOSED" | "ADOPTED" | "DROPPED";

/** One party's or group's version of a more general proposal. */
/** Enough of a party or group to name it and link to its page. Only parties have a colour. */
export type GroupRef = { slug: string; name: string; kind: string; color: string | null };

export type Way = {
  slug: string;
  title: string;
  proposedBy: GroupRef | null;
  proposedOn: string | null;
  target: string | null;
  status: ProposalStatus | null;
};

/** What a party, council or group has said about a claim. A dated record, not a rating. */
export type GroupPosition = {
  id: string;
  group: GroupRef;
  stance: VoiceStance;
  summary: string;
  asOf: string | null;
  sourceTitle: string;
  url: string;
};

type ClaimRef = { slug: string; title: string; tags: string[]; place: Place };

/** A party or group with everything it has said about the claims here. */
export type Group = GroupRef & {
  place: Place;
  about: string;
  url: string | null;
  branchOf: GroupRef | null;
  branches: GroupRef[];
  positions: (Omit<GroupPosition, "id" | "group"> & { claim: ClaimRef })[];
  proposals: (ClaimRef & { target: string | null; status: ProposalStatus | null; proposedOn: string | null; wayOf: { slug: string; title: string } | null })[];
  voices: { title: string; url: string; author: string | null; publishedOn: string | null }[];
};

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
  publishedOn: string | null;
  /** What it adds that the debate did not already have, in an editor's words. */
  /** What it brings to the debate, in one sentence, and whether that argument is new to it. */
  adds: string | null;
  isNew: boolean;
  /** For party material, whose it is. */
  group: GroupRef | null;
  raterCount: number;
  agreePct: number | null;
  wellConstructedPct: number | null;
  /** The third question is optional, so fewer people may have answered it. */
  newArgumentCount: number;
  newArgumentPct: number | null;
  plot: { left: number; top: number } | null;
};

/** An article once, with every claim it is attached to. */
export type NewsItem = Omit<Voice, "id" | "stance" | "plot"> & {
  voiceId: string;
  claims: { id: string; slug: string; title: string; tags: string[]; place: Place; stance: VoiceStance; debate: { slug: string; title: string } }[];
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
  place: Place;
  stage: Stage | null;
  wayOf: Way | null;
  ways: (Way & { raterCount: number; supportsCount: number; contradictsCount: number })[];
  positions: GroupPosition[];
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
  place: Place;
  stage: Stage | null;
  proposedBy: GroupRef | null;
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
  /** WAY_OF joins one version of a proposal to the general one, and is neither for nor against it. */
  relation: ConnectionRelation | "WAY_OF";
  strength: ConnectionStrength;
  contentious: boolean;
};

export type GraphData = { nodes: GraphNode[]; edges: GraphEdge[] };
