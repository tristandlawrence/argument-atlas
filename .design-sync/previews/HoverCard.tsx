import { HoverCard } from "frontend";

const claim = {
  id: "claim-1",
  slug: "minimum-wage-increases-unemployment",
  title: "Raising the minimum wage increases unemployment among low-skill workers",
  oneLiner: "Higher wage floors price some workers out of the market.",
  body: "Basic supply-and-demand reasoning suggests that raising the price of labor above its market-clearing level reduces the quantity of labor demanded, concentrated among the least experienced and lowest-skilled workers.",
  type: "FACT" as const,
  evidenceStrength: "MODERATE" as const,
  tags: ["economics", "labor-market"],
  raterCount: 340,
  agreePct: 41,
  wellConstructedPct: 68,
  scatter: [
    { left: 30, top: 40 },
    { left: 60, top: 55 },
    { left: 45, top: 20 },
  ],
  ownArguments: [
    {
      relation: "SUPPORTS" as const,
      label: "FOR" as const,
      text: "Card-Krueger-style natural experiments find limited disemployment effects at moderate wage levels.",
      weight: 4,
      opacity: 0.65,
    },
    {
      relation: "CONTRADICTS" as const,
      label: "AGAINST" as const,
      text: "Meta-analyses of the broader literature still find a small negative elasticity for teen employment.",
      weight: 7,
      opacity: 1,
    },
  ],
};

const row = {
  connectionId: "conn-1",
  relation: "CONTRADICTS" as const,
  statedStrength: "RELEVANT" as const,
  weight: 4,
  opacity: 0.65,
  otherClaim: {
    id: "claim-2",
    slug: "wage-floors-price-workers-out",
    title: "Wage floors price some workers out of the market entirely",
  },
  claimItself: claim,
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
};

export function Default() {
  return <HoverCard row={row} inline={false} onMutated={() => {}} />;
}

export function Inline() {
  return <HoverCard row={row} inline onMutated={() => {}} />;
}

export function Supports() {
  const supportsRow = {
    ...row,
    relation: "SUPPORTS" as const,
    relationSentence: "This claim reinforces the argument above.",
  };
  return <HoverCard row={supportsRow} inline={false} onMutated={() => {}} />;
}
