import { quadrantOf, type ClaimListItem } from "./types";

/**
 * The ready-made lists: the homepage carousel and the top of the claims
 * sidebar. Each one is derived from a principle in requirements.md (see the
 * table there) and is no more than a set of filters, so a reader can widen it.
 */
export type Slice = {
  key: string;
  title: string;
  blurb: string;
  params: Record<string, string>;
  test: (c: ClaimListItem) => boolean;
};

export const SLICES: Slice[] = [
  {
    key: "debates",
    title: "Active debates",
    blurb: "Where each argument starts, and the claim it currently turns on.",
    params: { status: "ROOT" },
    test: (c) => c.isRoot,
  },
  {
    key: "turning-points",
    title: "The questions themselves",
    blurb: "The claims each debate turns on. Argue here and you argue the whole debate.",
    params: { status: "TURNING" },
    test: (c) => c.isTurningPoint,
  },
  {
    key: "divided",
    title: "Well made, still divided",
    blurb: "Claims most raters judge well argued, where between half and three quarters agree.",
    params: { quadrant: "DIVIDED" },
    test: (c) => quadrantOf(c) === "DIVIDED",
  },
  {
    key: "steelmen",
    title: "Well made, unpersuasive",
    blurb: "Claims most raters judge well argued but do not agree with. The other side at its best.",
    params: { quadrant: "STEELMAN" },
    test: (c) => quadrantOf(c) === "STEELMAN",
  },
  {
    key: "needs-evidence",
    title: "Facts that need sources",
    blurb: "Factual claims with weak or no evidence attached. An invitation, not a verdict.",
    params: { type: "FACT", evidence: "NONE,WEAK" },
    test: (c) => c.type === "FACT" && (c.evidenceStrength === "NONE" || c.evidenceStrength === "WEAK"),
  },
  {
    key: "not-yet-rated",
    title: "Nobody has rated these",
    blurb: "Claims with no votes at all. The fastest way to make a difference to the data.",
    params: { status: "UNRATED" },
    test: (c) => c.raterCount === 0,
  },
  {
    key: "load-bearing",
    title: "Load-bearing claims",
    blurb: "Claims used in more than one place. If one of these falls, several debates move.",
    params: { status: "CROSS" },
    test: (c) => c.usedInCount >= 2,
  },
  {
    key: "competing-proposals",
    title: "Proposals inside debates",
    blurb: "Specific things someone proposes doing, argued beneath a larger question.",
    params: { type: "PROPOSAL", status: "ARGUMENT" },
    test: (c) => c.type === "PROPOSAL" && !c.isRoot,
  },
  {
    key: "values",
    title: "What people hold regardless",
    blurb: "Value claims: positions evidence cannot settle, where disagreement is not error.",
    params: { type: "VALUE" },
    test: (c) => c.type === "VALUE",
  },
  {
    key: "contested",
    title: "Contested right now",
    blurb: "Claims in contested status after edit wars or flags. Reading and rating stay open.",
    params: { status: "CONTESTED" },
    test: (c) => !!c.contestedAt,
  },
];
