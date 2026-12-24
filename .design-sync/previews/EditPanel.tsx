import { createPortal } from "react-dom";
import { EditPanel } from "frontend";

const claim = {
  id: "claim-1",
  slug: "minimum-wage-increases-unemployment",
  title: "Raising the minimum wage increases unemployment among low-skill workers",
  oneLiner: "Higher wage floors price some workers out of the market.",
  body: "Basic supply-and-demand reasoning suggests that raising the price of labor above its market-clearing level reduces the quantity of labor demanded, concentrated among the least experienced and lowest-skilled workers.",
  type: "FACT" as const,
  evidenceStrength: "MODERATE" as const,
  tags: ["economics", "labor-market"],
  contextBackground: "Debated since at least the 1990s Card-Krueger natural experiments in New Jersey fast food.",
  contextDisagreement: "Economists disagree mainly on magnitude and which workers are affected, not on direction alone.",
  contested: null,
  ageLabel: "3 months old",
  timeline: [{ label: "Opened", text: "Claim first added to the atlas." }],
  evidenceItems: [
    { id: "ev-1", type: "Reporting", citation: "Card & Krueger (1994), American Economic Review", url: null },
    { id: "ev-2", type: "Meta-analysis", citation: "Neumark & Wascher (2008), Minimum Wages", url: null },
  ],
  stats: {
    revisionCount: 4,
    revisionAuthorCount: 3,
    connectionCount: 6,
    evidenceCount: 2,
    crossDebateUsedInCount: 1,
  },
  votes: { raterCount: 340, agreePct: 41, wellConstructedPct: 68, scatter: [] },
  usedIn: [
    {
      connectionId: "conn-1",
      relation: "CONTRADICTS" as const,
      statedStrength: "RELEVANT" as const,
      weight: 4,
      opacity: 0.65,
      otherClaim: { id: "claim-2", slug: "wage-floors-price-workers-out", title: "Wage floors price some workers out of the market entirely" },
      relationSentence: "This claim complicates the argument above.",
      strengthDistribution: [
        { value: "TANGENTIAL" as const, label: "Tangential", count: 12, pct: 10, weight: 2 },
        { value: "RELEVANT" as const, label: "Relevant", count: 58, pct: 48, weight: 4 },
        { value: "DECISIVE" as const, label: "Decisive", count: 51, pct: 42, weight: 7 },
      ],
      strengthDefinitions: {
        decisive: "The parent claim largely stands or falls on this one.",
        relevant: "It adds real weight, but the parent claim survives without it.",
        tangential: "True perhaps, but it does little work for this claim.",
      },
    },
  ],
  supports: [],
  contradicts: [],
  revisions: [
    { id: "rev-1", authorName: "j.chen", summary: "Tightened the one-liner and added the Neumark & Wascher citation.", pending: false, createdAt: "2026-05-12T00:00:00Z", snapshot: {} },
    { id: "rev-2", authorName: "m.patel", summary: "Reworded body to avoid implying consensus.", pending: true, createdAt: "2026-07-30T00:00:00Z", snapshot: {} },
  ],
};

export function Default() {
  // Portal to document.body: the preview harness wraps every card in a
  // `transform` container for isolation, which (per spec) becomes the
  // containing block for `position: fixed` descendants — EditPanel's
  // full-viewport overlay would render at zero height otherwise. See
  // .design-sync/NOTES.md.
  return createPortal(<EditPanel claim={claim} onClose={() => {}} onMutated={() => {}} />, document.body);
}
