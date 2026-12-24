import { ConnectionRowList } from "frontend";

function makeClaim(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: "claim-2",
    slug: "wage-floors-price-workers-out",
    title: "Wage floors price some workers out of the market entirely",
    oneLiner: "Some workers become unemployable once the wage floor exceeds their productivity.",
    body: "When a worker's marginal productivity sits below the mandated wage floor, employing them becomes a loss for the firm regardless of how badly they want the job.",
    type: "OPINION" as const,
    evidenceStrength: "WEAK" as const,
    tags: ["economics"],
    raterCount: 210,
    agreePct: 38,
    wellConstructedPct: 59,
    scatter: [
      { left: 35, top: 45 },
      { left: 55, top: 30 },
    ],
    ownArguments: [],
    ...overrides,
  };
}

const rows = [
  {
    connectionId: "conn-1",
    relation: "CONTRADICTS" as const,
    statedStrength: "RELEVANT" as const,
    weight: 4,
    opacity: 0.65,
    otherClaim: { id: "claim-2", slug: "wage-floors-price-workers-out", title: "Wage floors price some workers out of the market entirely" },
    claimItself: makeClaim(),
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
  {
    connectionId: "conn-2",
    relation: "SUPPORTS" as const,
    statedStrength: "DECISIVE" as const,
    weight: 7,
    opacity: 1,
    otherClaim: { id: "claim-3", slug: "card-krueger-natural-experiments", title: "Card-Krueger natural experiments found no significant disemployment effect" },
    claimItself: makeClaim({
      id: "claim-3",
      title: "Card-Krueger natural experiments found no significant disemployment effect",
      type: "FACT" as const,
      evidenceStrength: "STRONG" as const,
    }),
    relationSentence: "This claim reinforces the argument above.",
    strengthDistribution: [
      { value: "TANGENTIAL" as const, label: "Tangential", count: 4, pct: 5, weight: 2 },
      { value: "RELEVANT" as const, label: "Relevant", count: 22, pct: 27, weight: 4 },
      { value: "DECISIVE" as const, label: "Decisive", count: 56, pct: 68, weight: 7 },
    ],
    strengthDefinitions: {
      decisive: "The parent claim largely stands or falls on this one.",
      relevant: "It adds real weight, but the parent claim survives without it.",
      tangential: "True perhaps, but it does little work for this claim.",
    },
  },
];

export function Upward() {
  return (
    <div style={{ maxWidth: 520 }}>
      <ConnectionRowList rows={rows} direction="upward" onMutated={() => {}} />
    </div>
  );
}

export function Downward() {
  return (
    <div style={{ maxWidth: 320 }}>
      <ConnectionRowList rows={rows} direction="downward" onMutated={() => {}} />
    </div>
  );
}
