import type { ConnectionStrength, ProposalStatus, Stage, VoiceStance } from "./types";
import { isClose, MIN_RATERS, quadrantOf, type Position, type Quadrant } from "./types";

export const STRENGTH_LABEL: Record<ConnectionStrength, string> = {
  DECISIVE: "Decisive",
  RELEVANT: "Relevant",
  TANGENTIAL: "Tangential",
};

/** One line per strength, for the rows of the weighing sheet, where it covers both sides at once. */
export const STRENGTH_ROW_COPY: Record<ConnectionStrength, string> = {
  DECISIVE: "The claim largely stands or falls on these",
  RELEVANT: "These add real weight without settling it",
  TANGENTIAL: "True perhaps, but they do little work here",
};

export const CLASSIFICATION_COPY: Record<string, string> = {
  FACT: "A claim about what is the case. It can be checked against evidence, and evidence can settle it.",
  OPINION: "A judgement about how to read the facts. Legitimate, but not the kind of claim evidence alone can settle.",
  VALUE: "A claim about what matters or what is right. Rests on principles rather than evidence — disagreement here is not error.",
  PROPOSAL: "A claim about what should be done. Usually stands on facts and values underneath it, which can be argued separately.",
  STRONG: "Supported by sources that directly substantiate the claim — research, official data, primary documents.",
  MODERATE: "Supported, but indirectly or partially: reporting, secondary analysis, or evidence covering part of the claim.",
  WEAK: "Sources are thin, contested, or only loosely connected to what the claim actually asserts.",
  NONE: "Nothing attached yet. Not a verdict on the claim — an invitation to supply what is missing.",
};

export const EVIDENCE_LABEL: Record<string, string> = {
  STRONG: "STRONG EVIDENCE",
  MODERATE: "MODERATE EVIDENCE",
  WEAK: "WEAK EVIDENCE",
  NONE: "NO EVIDENCE",
};

export const AGREE_TOOLTIP = "Share of raters who agree the claim is true (4 or 5 out of 5), independent of how well it is argued.";
export const WELL_CONSTRUCTED_TOOLTIP =
  "Share of raters who judge the claim argued properly (4 or 5 out of 5): evidence, logic, clarity. You can rate it well made and still disagree.";

export const STRENGTH_DEFINITIONS: Record<string, { supports: string; contradicts: string }> = {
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

export const TYPE_LABEL: Record<string, string> = {
  FACT: "Fact",
  OPINION: "Opinion",
  VALUE: "Value",
  PROPOSAL: "Proposal",
};

export const STAGE_COPY: Record<Stage["stage"], { label: string; meaning: string }> = {
  OPEN: { label: "Open", meaning: "People are arguing about this, and no decision is under way." },
  DECIDING: { label: "Being decided", meaning: "A vote, a bill, an inquiry or a ruling is under way." },
  DECIDED: { label: "Decided, now being tested", meaning: "A decision has been made. The question is whether it works and whether it should stay." },
  ARCHIVED: { label: "Archived", meaning: "Nobody is arguing about this any more. It is kept to read." },
};

export const VOICE_KIND_LABEL: Record<string, string> = {
  "op-ed": "Opinion",
  news: "News report",
  explainer: "Explainer",
  speech: "Speech",
  submission: "Submission",
  interview: "Interview",
  blog: "Blog",
  report: "Report",
  campaign: "Campaign",
  party: "Party material",
};

/** A date with no time, such as the day an article came out, the same wherever it is read. */
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** One-line scope for each topic. Free-string tags until the Phase 3 taxonomy; unknown tags get a generic line. */
export const TAG_COPY: Record<string, string> = {
  ENERGY: "Electricity and gas: generation, firming, prices, the grid and the transition.",
  CLIMATE: "Emissions, targets and the policies meant to reach them.",
  HOUSING: "Supply, prices, rents, planning and the tax settings that shape them.",
  TAX: "What is taxed, who pays, and the concessions that change behaviour.",
  ECONOMY: "Growth, investment, productivity and the public finances.",
  IMMIGRATION: "Permanent and temporary migration, its size, composition and effects.",
  EDUCATION: "Schools, universities and the international education sector.",
  LABOUR: "Jobs, wages, skills and the rules of work.",
  GOVERNANCE: "How decisions are made, by whom, and with what accountability.",
  ENVIRONMENT: "Nature, species, land and the laws that protect them.",
  TRANSPORT: "Roads, public transport, parking and how people move.",
  LOCAL: "Decisions made by councils and felt street by street.",
  TECHNOLOGY: "Digital infrastructure, platforms, data centres and their regulation.",
  DEFENCE: "Security, alliances and defence spending.",
  LAW: "Legislation, courts and legal process.",
  POLITICS: "Elections, parties and why people vote as they do.",
  HEALTH: "Health services, public health and medical regulation.",
  AGRICULTURE: "Farming, land use and the industries that depend on them.",
};

export const CONTENTIOUS_TOOLTIP =
  "Editors marked this as where the debate currently turns. Nothing is permanently the crux: the mark carries the date it was last confirmed and is re-checked every 90 days.";
export const CONTENTIOUS_REVIEW_TOOLTIP =
  "This was marked as where the debate turns more than 90 days ago and is due for review. It may no longer be the live question.";

export const QUADRANT_COPY: Record<Quadrant, string> = {
  COMPELLING: "More people agree than disagree, and more think it well made than not.",
  STEELMAN: "More people think it well made than not, but more disagree than agree. A good argument for a view most raters don't hold.",
  PARTISAN: "More people agree than disagree, but more think it poorly made than well made. Popular, weakly argued.",
  WEAK: "More people disagree than agree, and more think it poorly made than well made.",
  UNRATED: `Fewer than ${MIN_RATERS} people have rated this claim, so its results aren't shown yet.`,
};

export const ratedBy = (raters: number) => `${raters} ${raters === 1 ? "person has" : "people have"} rated this`;

/** "Compelling", and for a claim with no results to show, why. */
export const quadrantLabel = (q: Quadrant) => (q === "UNRATED" ? "Too few ratings" : q.charAt(0) + q.slice(1).toLowerCase());

/** A claim's tag, and what it means: "Somewhat compelling" when either question is close. */
export function ratingTag(c: { positions: Position[] }) {
  const quadrant = quadrantOf(c);
  if (!isClose(c)) return { label: quadrantLabel(quadrant), meaning: QUADRANT_COPY[quadrant] };
  return { label: `Somewhat ${quadrant.toLowerCase()}`, meaning: `${QUADRANT_COPY[quadrant]} It's close, so "somewhat".` };
}

/** Where a group stands on a claim. */
export const STANCE_WORD: Record<VoiceStance, string> = { SUPPORTS: "For", MIXED: "Partly", CONTRADICTS: "Against" };

export const STATUS_LABEL: Record<ProposalStatus, string> = { PROPOSED: "Proposed", ADOPTED: "Adopted", DROPPED: "Dropped" };
