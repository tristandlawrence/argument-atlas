import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.ts";
import type {
  ClaimStage,
  ClaimType,
  ConnectionRelation,
  ConnectionStrength,
  EvidenceStrength,
  Place,
  ProposalStatus,
  VoiceStance,
} from "../generated/prisma/enums.ts";
import { adds } from "./seed-articles.ts";
import { groups, type GroupDef, type GroupKey } from "./seed-groups.ts";
import { newClaims, newConnections } from "./seed-new-debates.ts";

/**
 * Seed data for Argument Atlas.
 *
 * Design rules (see requirements.md → "Seed content policy"):
 *
 *  1. One proposition per claim. If a title needs "and", "—" or "because" to
 *     hold together, it is two claims.
 *  2. Claims are a graph, not a tree. A claim is written once and connected to
 *     every debate it bears on, so "Where this claim is used" has real rows.
 *  3. Where each debate currently turns is itself a claim, with its own
 *     supports and contradicts, and its connection carries a dated
 *     "contentious" mark that is re-checked every 90 days.
 *  4. Every Fact claim carries at least one evidence item. The evidence badge
 *     is derived: no items → NONE, and STRONG requires a checkable source.
 *  5. Votes are demo data. They exist only so the plot and score bars render
 *     during development, are generated under an obviously synthetic voter id,
 *     and are skipped entirely when SEED_DEMO_VOTES=false or NODE_ENV=production.
 *     Nothing here is a measurement of public opinion.
 *  6. Context prose is written for each claim, never templated.
 *  7. A claim that is one party's version of another claim says so with
 *     `wayOf`, and is listed under it as one of the ways of doing it.
 *  8. A voice from a party, a minister or a candidate has the kind "party",
 *     so the pages can label it.
 *
 * The first six debates cluster around energy and housing so that
 * cross-debate reuse is natural rather than forced. The debates added in
 * December 2026 are in seed-new-debates.ts.
 */

const prisma = new PrismaClient();

const DEMO_VOTES = process.env.SEED_DEMO_VOTES !== "false" && process.env.NODE_ENV !== "production";
const AUTHOR = { authorId: "editors", authorName: "Argument Atlas editors" };

// --- deterministic helpers ----------------------------------------------------

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function boolSeries(total: number, trueCount: number, seed: number): boolean[] {
  return seededShuffle(Array.from({ length: total }, (_, i) => i < trueCount), seed);
}

function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

let seedCounter = 0;
function nextSeed() {
  seedCounter += 1;
  return seedCounter * 97;
}

// --- content types -----------------------------------------------------------

type Evidence = { type: EvidenceType; citation: string; url?: string };

/** Evidence taxonomy, verbatim from requirements.md → Data Models → EvidenceItem. */
type EvidenceType =
  | "Academic research"
  | "Official data"
  | "Official report"
  | "Legal text"
  | "Think tank / NGO"
  | "Journalism"
  | "Fact-check"
  | "Poll or survey"
  | "Video"
  | "Primary source"
  | "Personal / blog";

/** `fresh` counts the people who say a voice makes a new argument. It has no meaning on a claim. */
type DemoVotes = { n: number; agree: number; well: number; fresh?: number };

/** A public piece that makes the argument. Not evidence; never affects the badge. */
type VoiceDef = {
  title: string;
  outlet: string;
  author?: string;
  url: string;
  /** "party" is anything put out by a party, a minister or a candidate. */
  kind: "op-ed" | "news" | "explainer" | "speech" | "submission" | "interview" | "blog" | "report" | "campaign" | "party";
  stance: VoiceStance;
  /** YYYY-MM-DD. Left out when the page gives no date, never guessed. */
  publishedOn?: string;
  /** The argument this piece adds that the debate did not already have, in the editors' words. */
  newArgument?: string;
  /** Whose party material this is. Required when the kind is "party". */
  by?: GroupKey;
  /** Demo-only; a rated voice appears on the plot as a ring. */
  votes?: DemoVotes;
};

/** What a party, council or group has said about a claim, dated and sourced. A record, not a rating. */
type PositionDef = {
  group: GroupKey;
  stance: VoiceStance;
  summary: string;
  asOf?: string;
  source: string;
  url: string;
};

/** Where a debate is in its life. See requirements.md → Debate lifecycle. */
type StageDef = { stage: ClaimStage; note: string; reviewOn: string };

/** This claim is one specific version of a general proposal. */
type WayOfDef = { claim: string; proposedBy: GroupKey; target: string; proposedOn?: string; status: ProposalStatus };

export type ClaimDef = {
  key: string;
  title: string;
  oneLiner: string;
  body: string;
  type: ClaimType;
  evidenceStrength: EvidenceStrength;
  tags: string[];
  context: string;
  disagreement: string;
  evidence: Evidence[];
  timeline?: { label: string; text: string }[];
  /** Demo-only. Omit for a claim that should ship with no votes at all. */
  votes?: DemoVotes;
  voices?: VoiceDef[];
  /** Set on a debate, and on a claim that is about somewhere else. Everything else takes the place of the debate it argues in. */
  place?: Place;
  /** Required on every debate. */
  stage?: StageDef;
  positions?: PositionDef[];
  wayOf?: WayOfDef;
  contested?: { reason: string; hoursAgo: number; revertedBy: string[] };
};

export type ConnDef = {
  from: string;
  to: string;
  relation: ConnectionRelation;
  strength: ConnectionStrength;
  reason: string;
  /** Where the parent debate currently turns, with the date editors last confirmed it. One or two per root. */
  contentiousAsOf?: string;
  /** Demo-only distribution [decisive, relevant, tangential]. */
  votes?: [number, number, number];
};

// =============================================================================
// CLAIMS
// =============================================================================

const ENERGY = ["ENERGY"];
const HOUSING = ["HOUSING"];

const originalClaims: ClaimDef[] = [
  // ---------------------------------------------------------------------------
  // Debate 1 — nuclear ban
  // ---------------------------------------------------------------------------
  {
    key: "R-nuclear",
    title: "Australia should repeal its federal ban on nuclear power generation",
    oneLiner: "Whether the 1998 prohibition on nuclear power plants should be lifted. Repeal is a separate question from whether anyone would then build one.",
    body: "Two federal Acts prohibit the approval of a nuclear power plant anywhere in Australia. Repealing them would allow proposals to be assessed on their merits under the ordinary environmental, safety and planning regimes. Whether a plant would then be commercially viable, or built in time to matter, is argued below.",
    type: "PROPOSAL",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "CLIMATE"],
    stage: { stage: "OPEN", note: "The ban stands. The Coalition has promised to repeal it, so the next federal election could change that.", reviewOn: "2027-09-30" },
    positions: [
      { group: "coalition", stance: "SUPPORTS", summary: "Would repeal every ban on nuclear power and let it compete for the same support as other energy.", asOf: "2026-09-23", source: "ABC News", url: "https://www.abc.net.au/news/2026-09-23/coalition-energy-plan-scrap-renewables-climate-laws/107184376" },
      { group: "labor", stance: "CONTRADICTS", summary: "The energy minister calls nuclear power for data centres a pipe dream.", asOf: "2026-08-25", source: "The Nightly", url: "https://thenightly.com.au/politics/chris-bowen-declares-nuclear-to-power-data-centres-a-pipe-dream-ahead-of-national-cabinet-clash-over-energy-c-22772856" },
      { group: "greens", stance: "CONTRADICTS", summary: "Policy is to prohibit nuclear power plants.", source: "Greens policy, as amended in June 2026", url: "https://greens.org.au/policies/nuclear-and-uranium" },
      { group: "oneNation", stance: "SUPPORTS", summary: "Opposes the ban on commercial nuclear power and would move to repeal it.", asOf: "2026-11-07", source: "One Nation", url: "https://www.onenation.org.au/embracing-nuclear-energy-hydro-australia-future" },
      { group: "climateCouncil", stance: "CONTRADICTS", summary: "Says nuclear is too slow, too costly and too risky for Australia.", asOf: "2026-07-13", source: "Climate Council", url: "https://www.climatecouncil.org.au/nuclear-power-stations-are-not-appropriate-for-australia-and-probably-never-will-be/" },
    ],
    context:
      "Australia is the only G20 country with a legislated ban on nuclear power. The prohibition was inserted into [federal environment law](https://www.legislation.gov.au/C2004A00485/latest/text) and radiation-safety law in 1998 and 1999 as a condition of the Senate passing the bill that created the national radiation regulator ([Wikipedia overview](https://en.wikipedia.org/wiki/Nuclear_power_in_Australia)).\n\nThe question returned in 2024 when the federal opposition proposed government-owned reactors on coal sites. A [House select committee](https://en.wikipedia.org/wiki/Select_Committee_on_Nuclear_Energy) reported in February 2025 that nuclear was too expensive and too slow; the Coalition dissented. After losing the May 2025 election the Coalition dropped public ownership but, in its [September 2026 energy plan](https://www.abc.net.au/news/2026-09-23/coalition-energy-plan-scrap-renewables-climate-laws/107184376), pledged to repeal every legislative prohibition on nuclear and let it compete for the same underwriting as coal, gas and renewables. The new argument for repeal is demand from AI data centres.",
    disagreement:
      "Opponents of repeal raise cost, safety and timing. On timing, they say nothing nuclear could run before 2040, so it answers none of this decade's price or reliability problems. Supporters say that is a reason to start now, that lifting a ban commits no one to building, and that data centres are a new customer for nuclear power. The Senate would block repeal without Labor or the Greens, and state bans would remain either way.",
    evidence: [
      {
        type: "Legal text",
        citation: "Environment Protection and Biodiversity Conservation Act 1999 (Cth), s 140A — prohibition on approving nuclear installations",
        url: "https://www.legislation.gov.au/C2004A00485/latest/text",
      },
      {
        type: "Legal text",
        citation: "Australian Radiation Protection and Nuclear Safety Act 1998 (Cth), s 10 — prohibition on certain nuclear installations",
      },
    ],
    timeline: [
      { label: "1998–99", text: "The ban is written into federal radiation-safety and environment law as a condition of creating the national regulator." },
      { label: "2006", text: "A government-commissioned review finds nuclear could be competitive only with a carbon price. No legislative change follows." },
      { label: "2019", text: "A House committee recommends a partial lift of the moratorium for newer reactor designs. The recommendation is not acted on." },
      { label: "Jun 2024", text: "The federal opposition adopts a policy of government-owned reactors at seven former coal sites." },
      { label: "Feb 2025", text: "A House select committee's interim report finds nuclear too expensive and too slow; Coalition members dissent." },
      { label: "May 2025", text: "The Coalition loses the federal election with the nuclear policy on its platform." },
      { label: "Sep 2026", text: "The Coalition's energy plan pledges to repeal all nuclear prohibitions and to underwrite nuclear through the Capacity Investment Scheme, citing data-centre demand." },
      { label: "8 Dec 2026", text: "CSIRO's draft cost report finds the cheapest power system for 2050 gets about 70 per cent of its power from large-scale renewables. It is open for comment until 4 February 2027." },
    ],
    voices: [
      { title: "Repeal the red tape – switch on the future", outlet: "The Spectator Australia", author: "Fearghus Keogh", url: "https://www.spectator.com.au/2026/09/repeal-the-red-tape-switch-on-the-future/", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2026-09-05" },
      { title: "Coalition vows to 'take a chainsaw' to climate laws and offshore wind", outlet: "ABC News", author: "Jake Evans", url: "https://www.abc.net.au/news/2026-09-23/coalition-energy-plan-scrap-renewables-climate-laws/107184376", kind: "report", stance: "MIXED", publishedOn: "2026-09-23", votes: { n: 3, agree: 2, well: 3 } },
      { title: "Why nuclear energy is not worth the risk for Australia", outlet: "Climate Council", url: "https://www.climatecouncil.org.au/nuclear-power-stations-are-not-appropriate-for-australia-and-probably-never-will-be/", kind: "explainer", stance: "CONTRADICTS", publishedOn: "2026-07-13", votes: { n: 5, agree: 3, well: 3 } },
      { title: "Chris Bowen declares nuclear to power data centres a 'pipe dream'", outlet: "The Nightly", author: "Caitlyn Rintoul", url: "https://thenightly.com.au/politics/chris-bowen-declares-nuclear-to-power-data-centres-a-pipe-dream-ahead-of-national-cabinet-clash-over-energy-c-22772856", kind: "report", stance: "CONTRADICTS", publishedOn: "2026-08-25" },
      { title: "BHP wants Australia to scrap nuclear power ban", outlet: "Mining.com (Reuters)", url: "https://www.mining.com/web/bhp-wants-australia-to-scrap-nuclear-power-ban/", kind: "report", stance: "SUPPORTS", votes: { n: 4, agree: 2, well: 2 } },
      { title: "Submission to the NSW inquiry: lift the state nuclear prohibition", outlet: "Nuclear for Australia", url: "https://www.parliament.nsw.gov.au/lcdocs/submissions/95125/0126%20Nuclear%20for%20Australia.pdf", kind: "submission", stance: "SUPPORTS", votes: { n: 2, agree: 1, well: 1 } },
      { title: "Select Committee on Nuclear Energy: majority findings and Coalition dissent", outlet: "House of Representatives (via Wikipedia)", url: "https://en.wikipedia.org/wiki/Select_Committee_on_Nuclear_Energy", kind: "report", stance: "MIXED" },
      { title: "No economic case: global experts say nuclear makes no sense in Australia", outlet: "RenewEconomy", author: "Giles Parkinson", url: "https://reneweconomy.com.au/no-economic-case-global-experts-say-nuclear-has-role-in-some-countries-but-makes-no-sense-in-australia/", kind: "report", stance: "CONTRADICTS", publishedOn: "2026-10-12" },
      { title: "House debate on energy, 17 August 2026", outlet: "Parliament of Australia (via OpenAustralia)", url: "https://www.openaustralia.org.au/debates/?id=2026-08-17.155.1&m=769", kind: "speech", stance: "MIXED", publishedOn: "2026-08-17" },
    ],
    votes: { n: 17, agree: 7, well: 11 },
  },
  {
    key: "E-not-in-time",
    title: "Nuclear power cannot help with Australia's electricity prices or reliability in time to matter",
    oneLiner: "The pressure on bills and on the grid is this decade; a first reactor is the decade after next.",
    body: "The case for repeal is usually made in terms of today's problems: high bills, coal plants closing, a grid under strain. Each of those plays out in the 2020s and 2030s. Even on generous assumptions nothing nuclear would generate before 2040, by which time the coal fleet has closed and the firming it needed has been built from something else.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "Timing is one of several objections to nuclear power, alongside cost, safety and waste. Supporters of repeal say the timeline is an argument for starting now; opponents say it is an argument that nuclear answers a different question from the one being asked. The facts beneath this claim, each argued separately, are the 2040 estimate, the coal closure schedule and the firming already planned with gas.",
    disagreement:
      "The dates are broadly agreed. The disagreement is whether 'too late for this decade' settles the matter or merely shifts nuclear's role from replacing coal to replacing the gas and first-generation storage that will themselves age out in the 2040s.",
    evidence: [
      {
        type: "Official report",
        citation: "CSIRO and AEMO, GenCost — lead time discussion; AEMO Integrated System Plan — coal retirement and firming",
        url: "https://www.csiro.au/en/research/technology-space/energy/gencost",
      },
    ],
    votes: { n: 9, agree: 6, well: 7 },
  },
  {
    key: "E-distraction",
    title: "The political fight over nuclear is distracting from solving price and emissions problems now",
    oneLiner: "Attention and capital spent on a 2040s technology are not spent on the 2020s transition.",
    body: "Policy attention is finite. A multi-year argument about reactors that could not run for fifteen years crowds out decisions on transmission, storage, gas firming and household electrification that determine bills and emissions this decade. On this view the debate is costly even if repeal itself is harmless.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: [...ENERGY, "CLIMATE"],
    context:
      "This argument is about the debate rather than the law. It is made by people who might accept repeal in principle but regard the current contest as a delaying tactic, and by energy-industry voices who want policy certainty for projects already under way.",
    disagreement:
      "Opponents of this claim say it proves too much: any long-horizon decision could be called a distraction. They also note that a legislated ban is itself a political choice that forecloses the long horizon.",
    evidence: [],
    votes: { n: 7, agree: 4, well: 4 },
  },
  {
    key: "E-smr-ban",
    title: "The ban stops the market from finding cheaper and faster routes to nuclear, such as small modular reactors",
    oneLiner: "A prohibition rules out every future design, not just today's large plants.",
    body: "Cost and timeline estimates for nuclear are estimates for large reactors built once. Small modular designs promise factory production, shorter builds and smaller sites, and several are in licensing overseas. A legislated ban means no Australian proponent can test those promises against local conditions, however the technology develops.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: ENERGY,
    context:
      "This is the positive case for repeal that does not depend on building a large plant soon: it treats the ban as a restriction on what the market may discover. It is the argument most often made by people who are agnostic about whether nuclear will ever pencil out in Australia.",
    disagreement:
      "The reply is that small modular reactors do not yet exist commercially in comparable countries, so the option being preserved is speculative. Whether that matters depends on how one values keeping options open.",
    evidence: [],
    votes: { n: 8, agree: 5, well: 6 },
  },
  {
    key: "E-smr-none-built",
    title: "No commercial small modular reactor has yet operated in a Western country",
    oneLiner: "The designs being licensed overseas remain unbuilt; the most advanced US project collapsed on cost.",
    body: "Small modular reactors operate in Russia and China under state programs. In the United States, the NuScale project for a Utah utility consortium was cancelled in November 2023 after its estimated power price rose and subscribers withdrew. No Western SMR has reached commercial operation.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context: "How far small reactors have come is the test of the argument for keeping the option open. People differ on whether the record describes a technology that is early or one that is failing.",
    disagreement: "Supporters say cancelled first projects are normal and later designs are moving ahead. Critics say the cancelled United States project showed costs that no later design has escaped.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "World Nuclear Association, Small Nuclear Power Reactors — status of designs and projects",
        url: "https://world-nuclear.org/information-library/nuclear-fuel-cycle/nuclear-power-reactors/small-nuclear-power-reactors",
      },
    ],
    votes: { n: 6, agree: 5, well: 6 },
  },
  {
    key: "E-data-centres",
    title: "AI data centres need large amounts of firm power that nuclear could supply",
    oneLiner: "The newest argument for repeal: a customer that wants constant, emissions-free electricity and can pay for it.",
    body: "Australia has more than 160 operating data centres and over 200 more proposed. The Coalition argues that lifting the ban would let private operators contract for nuclear power for these loads, without any public money, and that a legislated prohibition deters that investment before it is even assessed.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "TECHNOLOGY"],
    context:
      "By 2026 the data-centre case had largely replaced coal replacement as the Coalition's stated reason for repeal. The energy minister called nuclear for data centres a 'pipe dream'; the shadow minister called refusing it a missed opportunity. The federal government is drafting national data-centre rules on power and water.",
    disagreement:
      "Whether data centres change the arithmetic: supporters say a willing private buyer removes the public-cost objection; opponents say the timeline objection is untouched, since data centres are being built now and nuclear is not.",
    evidence: [
      {
        type: "Journalism",
        citation: "The Nightly, 'Chris Bowen declares nuclear to power data centres a pipe dream', 25 August 2026",
        url: "https://thenightly.com.au/politics/chris-bowen-declares-nuclear-to-power-data-centres-a-pipe-dream-ahead-of-national-cabinet-clash-over-energy-c-22772856",
      },
    ],
    votes: { n: 7, agree: 3, well: 4 },
  },
  {
    key: "E-smr-data-centre-cost",
    title: "Modelling commissioned by the Australian Conservation Foundation found powering data centres with small modular reactors would cost billions of dollars a year more than solar with storage",
    oneLiner: "The 'Phantom Energy' report put the gap at between $6 billion and $11 billion a year.",
    body: "The report compared the cost of meeting projected data-centre demand with small modular reactors against large-scale solar and storage, and found the nuclear option several billion dollars a year dearer. It also noted that no commercial reactor has yet been built with the modular factory methods meant to bring costs down.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "TECHNOLOGY"],
    context:
      "This is the main factual reply to the data-centre argument. It was commissioned by an advocacy group opposed to nuclear, which is why it is rated moderate rather than strong; its inputs have not been independently audited.",
    disagreement:
      "Supporters of nuclear say the comparison assumes solar can meet a constant load and ignores the land and transmission costs of doing so; opponents say the gap is too large for those adjustments to close.",
    evidence: [
      {
        type: "Journalism",
        citation: "Canberra Times (AAP), 'Artificial intelligence, nuclear power a costly combo', 2026 — reporting the ACF-commissioned Phantom Energy analysis",
        url: "https://www.canberratimes.com.au/story/9390176/artificial-intelligence-nuclear-power-a-costly-combo/",
      },
    ],
    votes: { n: 5, agree: 3, well: 4 },
  },
  {
    key: "E-state-bans",
    title: "Repealing the federal ban would leave state prohibitions in place in New South Wales, Victoria and Queensland",
    oneLiner: "Three states have their own nuclear bans; federal repeal alone would not permit a plant in any of them.",
    body: "New South Wales, Victoria and Queensland each prohibit nuclear power facilities under state law. A federal repeal would remove one barrier but a plant on the east coast would also need the relevant state to repeal its Act, which the Coalition's plan acknowledges it would have to urge states to do.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "The layered bans are often lost in the federal debate. They matter for what 'repeal' actually achieves: it opens the question in Western Australia, South Australia and the territories, and hands the east coast question to state parliaments.",
    disagreement:
      "Not contested as fact. Supporters of repeal say removing the federal ban is the necessary first step whatever the states do; opponents say it shows how little a federal repeal would change on its own.",
    evidence: [
      {
        type: "Journalism",
        citation: "ABC News, 'Coalition vows to take a chainsaw to climate laws and offshore wind', 23 September 2026 — notes state bans would also need repeal",
        url: "https://www.abc.net.au/news/2026-09-23/coalition-energy-plan-scrap-renewables-climate-laws/107184376",
      },
    ],
    votes: { n: 4, agree: 4, well: 3 },
  },
  {
    key: "E-gencost",
    title: "CSIRO's GenCost report finds firmed renewables the cheapest new-build electricity for Australia and nuclear among the most expensive",
    oneLiner: "The national science agency's annual cost comparison puts wind and solar with storage and transmission below every other new-build option.",
    body: "GenCost, produced each year by CSIRO with the market operator, estimates the cost of building and running each generation technology in Australian conditions. Its recent editions find renewables with firming cheaper per megawatt-hour than new coal, gas or nuclear. Looking at 2050, the July 2026 report puts small modular reactors at the highest cost, with large-scale nuclear slightly above gas with carbon capture.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "GenCost is the reference cost study used by the Australian Energy Market Operator in system planning. It has been published annually since 2018 and is revised after public consultation each year. Its nuclear figures have been the most contested part of the report since 2023, and CSIRO has responded by publishing its assumptions and a longer discussion of them.\n\nThe [draft of the next edition](https://www.csiro.au/en/news/All/News/2026/December/New-GenCost-report-finds-Australias-lowest-cost-2050-electricity-system), released on 8 December 2026, compares whole power systems. It finds the cheapest in 2050 gets about 70 per cent of its power from large wind and solar farms and other large renewables, or about 80 per cent with rooftop solar. Comments close on 4 February 2027.",
    disagreement:
      "Critics accept the report exists and says this, but argue the comparison understates integration costs for renewables and overstates nuclear costs by assuming a first-of-a-kind build. Supporters note that each year's revision has been consulted on and the ranking has not changed.",
    evidence: [
      {
        type: "Official report",
        citation: "CSIRO and AEMO, GenCost: annual report on the cost of electricity generation technologies in Australia",
        url: "https://www.csiro.au/en/research/technology-space/energy/gencost",
      },
      {
        type: "Official report",
        citation: "CSIRO and AEMO, GenCost 2025–26 final report, July 2026 — cost ranking of nuclear and small modular reactors",
        url: "https://www.csiro.au/-/media/Energy/GenCost-2025-26-Final/GenCost_2025-26_Final_Report_20260715.pdf",
      },
    ],
    voices: [
      { title: "CSIRO says 80 pct renewables is best outcome \"if all you care about is cheap electricity\"", outlet: "RenewEconomy", author: "Sophie Vorrath", url: "https://reneweconomy.com.au/csiro-says-80-pct-renewables-is-best-outcome-if-all-you-care-about-is-cheap-electricity/", kind: "news", stance: "SUPPORTS", publishedOn: "2026-12-08" },
      { title: "Power grid run mostly on renewable energy the cheapest for Australia, CSIRO finds", outlet: "ABC News", author: "Tim Leslie and Nathan Morris", url: "https://www.abc.net.au/news/2026-12-08/renewable-dominant-grid-cheapest-gencost-shows/107462426", kind: "news", stance: "SUPPORTS", publishedOn: "2026-12-08" },
    ],
    votes: { n: 11, agree: 9, well: 10 },
  },
  {
    key: "E-not-before-2040",
    title: "Australia could not have a nuclear reactor generating electricity before 2040",
    oneLiner: "Legislation, licensing, site selection, workforce and construction each take years, and none has started.",
    body: "Starting from no regulator for power reactors, no licensed site and no construction supply chain, the sequence of repeal, regulatory design, licensing, approvals and a first-of-a-kind build is estimated by CSIRO and others at fifteen years or more. On that reckoning a decision taken now delivers first power around 2040 at the earliest.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "Whether nuclear could arrive in time to supply firm low-emissions power is central to the case for and against repeal. Many of the arguments about cost and about coal closures draw their force from this one estimate.",
    disagreement:
      "Supporters of the estimate point to the sequence of steps and to comparable first builds. Critics argue a determined government using a proven reactor design and existing coal sites could compress the timeline, and that estimates for first-of-a-kind builds are inherently pessimistic.",
    evidence: [
      {
        type: "Official report",
        citation: "CSIRO and AEMO, GenCost 2023–24 — discussion of lead times for a first Australian nuclear plant",
        url: "https://www.csiro.au/en/research/technology-space/energy/gencost",
      },
      {
        type: "Official report",
        citation: "House of Representatives Standing Committee on the Environment and Energy, Not without your approval: a way forward for nuclear technology in Australia (2019)",
      },
    ],
    votes: { n: 10, agree: 7, well: 8 },
  },
  {
    key: "E-no-regulator",
    title: "Australia has no licensing regime, construction supply chain or operating workforce for nuclear power reactors",
    oneLiner: "The national regulator licenses research reactors and medical facilities, not power plants.",
    body: "The Australian Radiation Protection and Nuclear Safety Agency regulates one research reactor at Lucas Heights and radiation use in medicine and industry. It has no framework for licensing, inspecting or decommissioning a power reactor, and no Australian firm has built one. Each of these would have to be created before construction could begin.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "Australia has operated research reactors since 1958 and has a mature radiation-safety profession. What it has never had is the much larger regulatory, engineering and training apparatus that power reactors require, which in other countries took a decade or more to establish.",
    disagreement:
      "The argument is mostly about how long the gap would take to close: whether regulatory frameworks can be adopted from the United States or Canada largely as-is, or must be built from first principles.",
    evidence: [
      {
        type: "Official report",
        citation: "Australian Radiation Protection and Nuclear Safety Agency — regulatory functions and licensed facilities",
        url: "https://www.arpansa.gov.au/",
      },
    ],
    votes: { n: 7, agree: 6, well: 6 },
  },
  {
    key: "E-uae-twelve-years",
    title: "The United Arab Emirates went from deciding to build nuclear power to first grid electricity in about twelve years, with no prior nuclear industry",
    oneLiner: "The Barakah project is the clearest recent case of a newcomer country building reactors from a standing start.",
    body: "The UAE adopted its nuclear policy in 2008, created a regulator and a utility, selected a Korean reactor design, and connected the first of four Barakah units to the grid in 2020. It did so with imported expertise and a vendor delivering a design already operating elsewhere.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "Barakah is cited by both sides. Proponents of nuclear point to it as proof that a newcomer can build quickly; opponents note that it relied on a non-democratic planning process, a single vendor relationship and conditions that do not transfer to Australia.",
    disagreement:
      "Whether it bears on Australia is where people differ. Twelve years from a 2026 start still lands in the late 2030s, so the example narrows the gap without closing it.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "World Nuclear Association, Nuclear Power in the United Arab Emirates — country profile",
        url: "https://world-nuclear.org/information-library/country-profiles/countries-t-z/united-arab-emirates",
      },
    ],
    // Deliberately a "steelman": well made, cited, and persuasive to fewer people.
    votes: { n: 7, agree: 3, well: 6 },
  },
  {
    key: "E-coal-closures",
    title: "Most of the National Electricity Market's remaining coal-fired capacity is scheduled to close by the late 2030s",
    oneLiner: "Owners' announced closure dates, and the market operator's planning scenarios, retire the bulk of the coal fleet within fifteen years.",
    body: "The Australian Energy Market Operator's Integrated System Plan models the exit of most coal generation across the eastern states during the 2030s, consistent with dates announced by plant owners. Several plants have brought their dates forward rather than back.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "Coal still supplies the largest share of eastern-state electricity, so its exit schedule sets the deadline for whatever replaces it. The schedule has repeatedly moved earlier as plants have become less reliable and less profitable.",
    disagreement:
      "The schedule itself is accepted. The argument is about whether closures will slip if replacement capacity is late, which would change the timing calculation for every firming technology.",
    evidence: [
      {
        type: "Official report",
        citation: "Australian Energy Market Operator, Integrated System Plan — coal retirement schedule and scenarios",
        url: "https://aemo.com.au/energy-systems/major-publications/integrated-system-plan-isp",
      },
    ],
    votes: { n: 8, agree: 7, well: 6 },
  },
  {
    key: "E-gas-firming",
    title: "AEMO's Integrated System Plan relies on gas-fired generation to firm renewables through the 2030s and beyond",
    oneLiner: "The market operator's own plan keeps gas peakers in the mix as backup, run for a small number of hours a year.",
    body: "In every Integrated System Plan scenario, gas-fired peaking plants remain in the system to cover long periods of low wind and solar output. Their capacity is held or grows while their total energy output falls, because they run rarely.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "This is one of the few points on which the market operator, gas producers and most renewable advocates agree in substance while disagreeing in emphasis: gas as insurance, running rarely, is part of the plan.",
    disagreement:
      "The dispute is over quantity and duration: how many hours a year, for how many decades, and whether storage or hydrogen displaces it sooner than the plan assumes.",
    evidence: [
      {
        type: "Official report",
        citation: "Australian Energy Market Operator, Integrated System Plan — role of gas-powered generation",
        url: "https://aemo.com.au/energy-systems/major-publications/integrated-system-plan-isp",
      },
    ],
    votes: { n: 6, agree: 5, well: 5 },
  },
  {
    key: "E-ban-separate",
    title: "Repealing the ban is a separate decision from building reactors",
    oneLiner: "A repeal does not fund, site or approve a plant. It only stops the law from answering the question in advance.",
    body: "Every other generation technology is assessed on its merits through planning, environmental and safety approval. Repeal would put nuclear on the same footing. Any plant would still need a proponent, finance, a site, a licence and public consent.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: ENERGY,
    context:
      "This argument tries to separate two questions the public debate usually runs together: whether the law should forbid nuclear, and whether Australia should build it. Many who oppose building reactors still accept this distinction; many who support them think it understates how much repeal would change investor behaviour.",
    disagreement:
      "Opponents answer that in practice repeal would be read as a signal, and that signals shape where capital and political attention go. Whether a legal change can be 'neutral' in that sense is the real dispute.",
    evidence: [],
  },
  {
    key: "E-france-ontario",
    title: "France and Ontario run among the lowest-emissions large electricity grids in the world, with nuclear as the backbone",
    oneLiner: "Two large grids decarbonised decades ago on a nuclear-heavy mix, with hydro and later renewables around it.",
    body: "France generates around two-thirds of its electricity from nuclear and has grid emissions intensity a fraction of Australia's. Ontario closed its last coal plant in 2014, relying on nuclear and hydro. Both are regularly cited as proof that a large grid can run reliably at very low emissions.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "The two examples are the standard evidence that nuclear-based decarbonisation works at scale. Their fleets were built in the 1970s and 1980s under conditions very different from today's: state-directed, serial construction of a standard design.",
    disagreement:
      "The record is undisputed. What is disputed is whether a grid can be built this way now, in a country without an existing fleet, at a cost that competes with alternatives that did not exist in 1980.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Ember, electricity data explorer — generation mix and carbon intensity by country and region",
        url: "https://ember-energy.org/data/",
      },
    ],
    votes: { n: 8, agree: 6, well: 7 },
  },
  {
    key: "E-unsafe",
    title: "A serious nuclear accident is too great a risk for Australia to take",
    oneLiner: "Such accidents are rare, but the harm can last for decades and falls on people who did not choose it.",
    body: "The accidents at Chernobyl and Fukushima forced large evacuations and left some land closed for decades. A rare event can still be a poor bet when the harm is this severe and lasts this long, and when other ways of making electricity do not carry it.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "Safety is one of the oldest arguments against nuclear power. It covers the risk of a rare but severe accident, and who would carry that risk.",
    disagreement:
      "Opponents of this claim argue that reactor designs, regulation and siting have changed substantially since both accidents, and that per unit of electricity nuclear has a lower death toll than coal or gas. Supporters answer that averages understate the harm of a single severe accident, including long evacuations and land that cannot be used.",
    evidence: [
      {
        type: "Official report",
        citation: "World Nuclear Association, Fukushima Daiichi Accident — evacuation and contamination",
        url: "https://world-nuclear.org/information-library/safety-and-security/safety-of-plants/fukushima-daiichi-accident",
      },
    ],
    // Deliberately in the Weak quadrant: widely heard, poorly constructed, few agree once asked.
    votes: { n: 7, agree: 2, well: 1 },
  },

  // ---------------------------------------------------------------------------
  // Debate 2 — east-coast gas reservation
  // ---------------------------------------------------------------------------
  {
    key: "R-gas",
    title: "The gas reservation scheme will lower east-coast gas prices",
    oneLiner: "Parliament has passed a law reserving gas for domestic buyers. The question now is whether the scheme will do what it was announced to do.",
    body: "Parliament passed the scheme on 27 November 2026. From 1 January 2028 the largest LNG exporters must offer up to 20 per cent of their export volumes to Australian buyers, guided by a target of about 110 per cent of forecast domestic demand. The minister can reduce an exporter's obligation to protect export contracts signed by 22 December 2025. Western Australia is exempt. The government says prices will fall and has declined to say by how much.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "ECONOMY"],
    stage: { stage: "DECIDED", note: "The law has passed. Whether prices fall can only be tested after the scheme starts on 1 January 2028.", reviewOn: "2028-01-01" },
    positions: [
      { group: "labor", stance: "SUPPORTS", summary: "Says the scheme will bring prices down, but has not said by how much.", asOf: "2026-05-07", source: "ABC News", url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532" },
      { group: "greens", stance: "CONTRADICTS", summary: "Say a reservation does not guarantee cheaper gas. Want an export tax of at least 25 per cent instead.", asOf: "2026-11-26", source: "Greens release, via The National Tribune", url: "https://www.nationaltribune.com.au/labor-liberal-gas-reservation-deal-leaves-australians-shortchanged-by-billions/" },
      { group: "coalition", stance: "MIXED", summary: "Backs a gas reservation and let the bill pass. Says it must lower prices through more supply and not price controls.", asOf: "2026-09-10", source: "Senator Susan McDonald", url: "https://susanmcdonald.com.au/labors-reservation-must-secure-more-gas-more-investment-and-cheaper-power/" },
      { group: "oneNation", stance: "SUPPORTS", summary: "Says reserving gas would push local prices down, but opposes it because it would hurt onshore development.", source: "One Nation gas policy, July 2026", url: "https://assets.nationbuilder.com/onenation/pages/47805/attachments/original/1784168858/ON-GasPolicy.pdf" },
      { group: "aep", stance: "CONTRADICTS", summary: "Says the scheme will put off investment in new supply.", asOf: "2026-05-19", source: "Mining Weekly (Reuters)", url: "https://www.miningweekly.com/article/australian-energy-producers-say-gas-review-falls-short-on-supply-goals-2026-05-19" },
    ],
    context:
      "Until 2015 the east-coast market was isolated. The Gladstone export terminals linked domestic prices to Asian ones just as the Bass Strait fields began to decline, and east-coast prices roughly tripled. The competition regulator has run a [standing inquiry](https://www.accc.gov.au/inquiries-and-consultations/gas-inquiry-2017-30) since 2017; governments added an export-control mechanism, a price cap and a code of conduct, but not reservation.\n\nThat changed in 2026. A [Gas Market Review](https://industry.gov.au/news/australian-governments-gas-market-review-recommends-domestic-gas-reservation-policy) recommended reservation; on [7 May 2026](https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532) the government announced a 20 per cent reservation of export volumes from July 2027, with pre-December-2025 contracts preserved. Producers split: APLNG and Shell accepted it, Santos opposed it. In September 2026 the rule was softened to reserve about 110 per cent of forecast domestic demand. The [law passed on 27 November](https://www.eutility.com.au/article/gas-reservation-bill-passes-parliament/) with Coalition support, and moved the start to 1 January 2028. See the [Wikipedia summary](https://en.wikipedia.org/wiki/Domestic_Gas_Reservation_Scheme_Australia_2027).",
    disagreement:
      "The government says the scheme will bring prices down. Critics of the design say that protecting existing contracts and pegging the reserve to forecast demand leaves too little new gas to move prices before the 2030s. Producers say it will discourage new supply. The Greens opposed the scheme and want an export tax instead.",
    evidence: [
      {
        type: "Journalism",
        citation: "eutility.com.au, 'Gas reservation bill passes: what changes in 2028', November 2026",
        url: "https://www.eutility.com.au/article/gas-reservation-bill-passes-parliament/",
      },
      {
        type: "Journalism",
        citation: "ABC News, 'Gas export restrictions and better domestic prices promised under new east coast reservation policy', 7 May 2026",
        url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532",
      },
      {
        type: "Official report",
        citation: "Department of Industry, Science and Resources — Gas Market Review recommends a domestic gas reservation policy",
        url: "https://industry.gov.au/news/australian-governments-gas-market-review-recommends-domestic-gas-reservation-policy",
      },
    ],
    timeline: [
      { label: "2006", text: "Western Australia adopts a domestic reservation policy for new LNG projects." },
      { label: "2015", text: "The first Queensland LNG export cargo leaves Gladstone, linking east-coast gas to Asian prices." },
      { label: "2017", text: "The Australian Domestic Gas Security Mechanism is created. The ACCC's standing gas inquiry begins." },
      { label: "22 Dec 2025", text: "Cut-off date: export contracts signed by this date can later be protected from the reservation." },
      { label: "7 May 2026", text: "The government announces a 20 per cent reservation of Queensland LNG export volumes from July 2027." },
      { label: "Sep 2026", text: "The rule is softened to reserve about 110 per cent of forecast domestic demand; industry welcomes the change and warns of oversupply." },
      { label: "27 Nov 2026", text: "Parliament passes the scheme with Coalition support, with a later start and an exemption for Western Australia." },
      { label: "1 Jan 2028", text: "The obligation to supply domestic buyers is due to start." },
    ],
    voices: [
      { title: "Gas export restrictions and better domestic prices promised under new east coast reservation policy", outlet: "ABC News", author: "Jane Norman", url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532", kind: "report", stance: "MIXED", publishedOn: "2026-05-07", votes: { n: 3, agree: 2, well: 3 } },
      { title: "Australian gas exporters will be forced to set aside local supply for domestic users", outlet: "The Conversation", author: "Kevin Morrison, UTS", url: "https://theconversation.com/australian-gas-exporters-will-be-forced-to-set-aside-local-supply-for-domestic-users-282366", kind: "explainer", stance: "SUPPORTS", publishedOn: "2026-05-07", votes: { n: 4, agree: 3, well: 4 } },
      { title: "Gas Market Review recommends domestic gas reservation policy", outlet: "Department of Industry, Science and Resources", url: "https://industry.gov.au/news/australian-governments-gas-market-review-recommends-domestic-gas-reservation-policy", kind: "report", stance: "SUPPORTS" },
      { title: "Australian Energy Producers say gas review falls short on supply goals", outlet: "Mining Weekly (Reuters)", url: "https://www.miningweekly.com/article/australian-energy-producers-say-gas-review-falls-short-on-supply-goals-2026-05-19", kind: "report", stance: "CONTRADICTS", publishedOn: "2026-05-19", votes: { n: 2, agree: 0, well: 1 } },
      { title: "Australia softens gas reserve rule for LNG exporters", outlet: "Mining Weekly (Reuters)", url: "https://www.miningweekly.com/article/australia-softens-gas-reserve-rule-for-lng-exporters-2026-09-10", kind: "report", stance: "MIXED", publishedOn: "2026-09-10" },
      { title: "Santos boss Kevin Gallagher will take Feds 'at their word' on future of contracts under gas reservation policy", outlet: "The Nightly", author: "Matt Mckenzie", url: "https://thenightly.com.au/business/santos-boss-kevin-gallagher-will-take-feds-at-their-word-on-future-of-contracts-under-gas-reservation-policy-c-22338808", kind: "interview", stance: "CONTRADICTS", publishedOn: "2026-05-26" },
      { title: "Gas export project to stop dipping into domestic market", outlet: "Illawarra Mercury (AAP)", url: "https://www.illawarramercury.com.au/story/9347341/gas-export-project-to-stop-dipping-into-domestic-market/", kind: "report", stance: "SUPPORTS" },
    ],
    votes: { n: 12, agree: 6, well: 7 },
  },
  {
    key: "E-grandfathered-contracts",
    title: "Protecting export contracts signed by 22 December 2025 leaves the gas scheme too little gas to move prices for years",
    oneLiner: "Most current east-coast production is already contracted; the reserve bites only on new supply.",
    body: "The law lets the minister reduce an exporter's obligation where it would otherwise breach an export contract signed by 22 December 2025. The protection is not automatic, and renewals after that date are not covered. The three Queensland ventures sold most of their output under long-term contracts years ago. Critics say that leaves only a thin slice of new and uncontracted gas, too small to shift the domestic price before the 2030s.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "This is where the reservation debate now sits. Producers wanted only new gas included and largely got it; the Greens say the policy was written by the industry; the government says a 'modest' oversupply is enough. The September 2026 softening, which pegs the reserve to about 110 per cent of forecast demand, sharpened the question.",
    disagreement:
      "Supporters of the design say that at the margin even a modest oversupply sets the price, and point to modelling that extra Queensland supply lowers southern prices. Critics say that with Santos the only major venture not already supplying the domestic market, the scheme mostly formalises what two of three producers already do.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Quinn Emanuel, client alert on the Domestic Gas Reservation Bill, 3 November 2026 — how contracts signed by 22 December 2025 are treated",
        url: "https://www.quinnemanuel.com/the-firm/publications/client-alert-australian-bill-would-limit-lng-exports-what-it-means-for-foreign-investors/",
      },
      {
        type: "Journalism",
        citation: "ABC News, 7 May 2026 — contracts entered before December 2025 preserved; minister will not say how far prices fall",
        url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532",
      },
      {
        type: "Journalism",
        citation: "The Conversation, Kevin Morrison, 7 May 2026 — exemptions, consultation risk and WA compliance record",
        url: "https://theconversation.com/australian-gas-exporters-will-be-forced-to-set-aside-local-supply-for-domestic-users-282366",
      },
    ],
    votes: { n: 7, agree: 4, well: 5 },
  },
  {
    key: "E-softened-110",
    title: "The gas reserve is now set at about 110 per cent of forecast domestic demand",
    oneLiner: "The September 2026 change ties the reserve to what Australians are expected to use, not to how much is exported.",
    body: "Reuters reported in September 2026 that the government had moved from a flat 20 per cent of export volumes to a reserve of roughly 110 per cent of estimated domestic demand. Industry welcomed the change while warning that oversupply could depress prices and deter new development. The law passed in November 2026 kept the target.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "The softening is the most recent move in the design fight and the clearest test of whether the scheme binds. The law passed in November 2026 kept a target of about 110 per cent.",
    disagreement:
      "Some see a sensible adjustment to what the market needs. Others see a retreat that leaves the price problem where it was.",
    evidence: [
      {
        type: "Journalism",
        citation: "Mining Weekly (Reuters), 'Australia softens gas reserve rule for LNG exporters', 10 September 2026",
        url: "https://www.miningweekly.com/article/australia-softens-gas-reserve-rule-for-lng-exporters-2026-09-10",
      },
    ],
    votes: { n: 5, agree: 4, well: 4 },
  },

  {
    key: "E-santos-not-supplying",
    title: "Santos runs the only Queensland gas export venture that sells little gas locally",
    oneLiner: "The other two ventures already supply the domestic market.",
    body: "Three ventures export gas from Queensland. Reporting on the September 2026 change said Australia Pacific LNG and Shell's QCLNG already sell significant volumes to Australian buyers, while Santos's GLNG does not. A reserve set close to demand therefore asks most of one company.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context: "Who already supplies the local market decides how much new gas the reserve would bring to it.",
    disagreement: "Some read this as a sign that the scheme targets the right company. Others say it shows how little new gas the scheme would add.",
    evidence: [
      {
        type: "Journalism",
        citation: "Mining Weekly (Reuters), 'Australia softens gas reserve rule for LNG exporters', 10 September 2026",
        url: "https://www.miningweekly.com/article/australia-softens-gas-reserve-rule-for-lng-exporters-2026-09-10",
      },
    ],
  },
  {
    key: "E-southern-price-modelling",
    title: "Modelling cited in support of the scheme found that additional Queensland supply would lower wholesale prices in New South Wales and Victoria",
    oneLiner: "The government's 'modest oversupply' claim rests on this kind of result.",
    body: "An Energy Edge study cited by The Conversation found that extra gas from Queensland flowing south would reduce prices in the southern states, where the Bass Strait decline is sharpest. The government expects the reservation to create a modest domestic oversupply with the same effect.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "This is the factual plank under the government's price claim. It is modelling of supply effects, not of the scheme as finally designed.",
    disagreement:
      "Critics accept the direction and dispute the magnitude once exemptions and the demand peg are applied.",
    evidence: [
      {
        type: "Journalism",
        citation: "The Conversation, Kevin Morrison, 7 May 2026 — Energy Edge study on southern prices",
        url: "https://theconversation.com/australian-gas-exporters-will-be-forced-to-set-aside-local-supply-for-domestic-users-282366",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "E-investment-deterrent",
    title: "Mandatory reservation will deter investment in new gas supply and worsen the shortfall it is meant to fix",
    oneLiner: "The producers' central objection: forced local sales at any price make new fields harder to finance.",
    body: "Australian Energy Producers argued the draft imposed complex and opaque compliance obligations, would undermine trust with Asian buyers, and would deter investment. Santos's chief executive said forcing sales at any price could 'kill companies'; a smaller producer called the scheme 'nationalisation by stealth'. If new supply does not come, the argument runs, prices rise regardless of reservation.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "ECONOMY"],
    context:
      "This objection shaped the September softening. It is the industry's position rather than an independent finding, and the industry was itself split: two of the three Queensland ventures accepted reservation.",
    disagreement:
      "Supporters of the scheme answer that Western Australia reserved gas for twenty years without choking investment, and that producers who already supply the domestic market had no difficulty accepting the rule.",
    evidence: [
      {
        type: "Journalism",
        citation: "Mining Weekly (Reuters), 'Australian Energy Producers say gas review falls short on supply goals', 19 May 2026",
        url: "https://www.miningweekly.com/article/australian-energy-producers-say-gas-review-falls-short-on-supply-goals-2026-05-19",
      },
      {
        type: "Journalism",
        citation: "The Nightly, 'Santos boss Kevin Gallagher will take Feds at their word on future of contracts under gas reservation policy', 2026",
        url: "https://thenightly.com.au/business/santos-boss-kevin-gallagher-will-take-feds-at-their-word-on-future-of-contracts-under-gas-reservation-policy-c-22338808",
      },
    ],
    votes: { n: 6, agree: 2, well: 4 },
  },
  {
    key: "E-industry-split",
    title: "Two of the three Queensland gas exporters accepted a reservation scheme",
    oneLiner: "The industry's own split weakens the claim that reservation is unworkable.",
    body: "Reporting around the May 2026 announcement described the LNG industry as broadly supportive, chiefly to end ad hoc interventions by successive governments, with Australia Pacific LNG and Shell's QCLNG accepting the policy and Santos's GLNG preferring the status quo. GLNG is also the venture that has drawn most on domestic gas to meet export contracts.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "Which producers objected, and why, is a useful check on the investment-deterrence argument: the objector is the venture with the least domestic supply and the most to lose.",
    disagreement: "Producers say they accepted it to end repeated government interventions, not because they liked it. Critics say it shows the scheme asks little of those two.",
    evidence: [
      {
        type: "Journalism",
        citation: "ABC News, 7 May 2026 — industry broadly supportive; Illawarra Mercury (AAP), 'Gas export project to stop dipping into domestic market'",
        url: "https://www.illawarramercury.com.au/story/9347341/gas-export-project-to-stop-dipping-into-domestic-market/",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "E-export-tax-instead",
    title: "Australia should tax gas exports rather than reserve gas for domestic buyers",
    oneLiner: "The competing proposal from the Greens and Senator Pocock: price the exports, do not ration them.",
    body: "Instead of requiring producers to set gas aside, an export levy would make overseas sales less attractive relative to domestic ones and return revenue to the public. The Greens argued the reservation policy was written by the industry for the industry; Senator David Pocock's dissenting report to a Senate committee recommended a 25 per cent tax on all gas exports. The government ruled out gas tax increases in the May 2026 budget, citing fuel security during the Middle East conflict.",
    type: "PROPOSAL",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "TAX"],
    context:
      "A competing answer to the same problem, argued at the same Senate committee that considered reservation. It belongs in this debate because the case for reservation is partly the case against doing this instead. Its two factual legs, that a tax would lower prices and that it would raise revenue, are argued separately below.",
    disagreement:
      "Supporters of reservation say a tax raises exporters' costs without guaranteeing any domestic volume; supporters of a tax say reservation guarantees volume for whoever producers choose to sell to, at a price the government will not forecast, and forgoes the revenue.",
    evidence: [
      {
        type: "Journalism",
        citation: "ABC News, 7 May 2026 — Greens and Pocock positions on export taxation; government rules out budget gas tax changes",
        url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532",
      },
    ],
    votes: { n: 6, agree: 3, well: 4 },
  },
  {
    key: "E-export-tax-lowers-prices",
    title: "A tax on gas exports would lower domestic gas prices",
    oneLiner: "The effect claim underneath the tax proposal.",
    body: "If exporting attracts a levy and domestic sales do not, producers have a reason to sell locally at a price below export parity, and the domestic price settles lower. Proponents argue this works through price rather than volume, so it does not depend on how much gas a reservation scheme captures or on which contracts are exempt.",
    type: "OPINION",
    evidenceStrength: "WEAK",
    tags: [...ENERGY, "TAX"],
    context:
      "Separated from the proposal because one can accept that a tax would lower prices and still prefer reservation, or doubt the price effect and still want the revenue.",
    disagreement:
      "Critics say producers with long-term export contracts would absorb or pass through the levy rather than divert gas, so the domestic price effect could be small, and that a levy set high enough to work would deter new supply.",
    evidence: [
      {
        type: "Journalism",
        citation: "ABC News, 7 May 2026 — Greens' argument that an export tax would lower domestic prices",
        url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532",
      },
    ],
    votes: { n: 4, agree: 2, well: 2 },
  },
  {
    key: "E-export-tax-revenue",
    title: "An export tax would raise public revenue that a reservation scheme forgoes",
    oneLiner: "Reservation moves gas; a tax also moves money.",
    body: "A levy on exports accrues to the budget; a reservation obligation does not. Senator Pocock's dissent paired a 25 per cent export tax with a cap on decommissioning-cost deductions as a revenue package. A cross-party Senate committee agreed the government should revisit gas taxation once the Middle East conflict ends, without reaching consensus on the design.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: [...ENERGY, "TAX"],
    context:
      "The revenue argument is the part of the tax case that does not depend on the price effect at all.",
    disagreement:
      "Supporters say the public should share in the value of its own gas. Opponents say the revenue comes at the cost of investment in new supply, which is the same objection made to reservation.",
    evidence: [
      {
        type: "Journalism",
        citation: "ABC News, 7 May 2026 — Pocock dissenting report and Senate committee on gas taxation",
        url: "https://www.abc.net.au/news/2026-05-07/east-coast-gas-reservation-policy-announced-to-avert-shortages/106651532",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "E-wa-cheap-gas",
    title: "Western Australia's low domestic gas prices owe more to abundant, cheap offshore gas and a small market than to reservation",
    oneLiner: "The precedent may show geology, not policy.",
    body: "Western Australia's LNG projects draw on large offshore fields with low production costs, and its domestic market is a fraction of the east coast's. Critics of the comparison argue those conditions would produce low prices with or without a reservation rule, so the policy cannot be credited with the gap.",
    type: "OPINION",
    evidenceStrength: "WEAK",
    tags: ENERGY,
    place: "WESTERN_AUSTRALIA",
    context:
      "The causal question behind the WA comparison. It is rarely separated out in public debate, where 'WA has reservation and cheap gas' is treated as settling the matter.",
    disagreement:
      "Supporters of reservation answer that WA's domestic price has tracked well below what its export-linked price would have been, which is the policy's effect regardless of how cheap the gas is to produce.",
    evidence: [
      {
        type: "Journalism",
        citation: "The Conversation, Kevin Morrison, 7 May 2026 — notes compliance with WA's 15 per cent reservation has been poor",
        url: "https://theconversation.com/australian-gas-exporters-will-be-forced-to-set-aside-local-supply-for-domestic-users-282366",
      },
    ],
    votes: { n: 5, agree: 2, well: 4 },
  },
  {
    key: "E-wa-domgas",
    title: "Western Australia reserves 15 per cent of LNG project gas for local buyers",
    oneLiner: "It is the only state to have done so for years, and its gas has usually been cheaper than the east coast's.",
    body: "Since 2006 Western Australia has negotiated a 15 per cent domestic reservation into the approval of each LNG project. Through the east-coast price spikes of 2017 and 2022 its domestic wholesale prices stayed a fraction of eastern levels.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    place: "WESTERN_AUSTRALIA",
    context:
      "Western Australia is a natural comparison because it is the only part of the country that has run the policy, and because its gas market is physically separate from the east coast's.",
    disagreement: "Supporters credit the policy for the price gap. Others credit cheap offshore gas and a small market, and point to reports that companies have not always supplied what they promised.",
    evidence: [
      {
        type: "Official report",
        citation: "Government of Western Australia, Western Australian Domestic Gas Policy",
      },
      {
        type: "Official report",
        citation: "Australian Competition and Consumer Commission, Gas Inquiry — east-coast and western price comparisons",
        url: "https://www.accc.gov.au/inquiries-and-consultations/gas-inquiry-2017-30",
      },
    ],
    votes: { n: 8, agree: 6, well: 5 },
  },
  {
    key: "E-east-prices",
    title: "East-coast wholesale gas prices more than doubled after LNG exports from Queensland began in 2015",
    oneLiner: "Domestic buyers moved from an isolated market to one priced off Asian LNG, and paid for it.",
    body: "Before 2015, east-coast gas typically traded at $3 to $4 a gigajoule. The competition regulator's inquiry documents offers to domestic buyers rising to between $8 and $12 within three years of exports beginning, with spikes well above that in 2022.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ENERGY,
    context:
      "The price rise is the event the whole reservation debate responds to. Manufacturers who use gas as a feedstock, not just a fuel, were hit hardest, and several closures were attributed to it.",
    disagreement:
      "Some say exports caused the rise. Others say it also reflects shrinking southern fields and state bans on onshore gas, which happened over the same years.",
    evidence: [
      {
        type: "Official report",
        citation: "Australian Competition and Consumer Commission, Gas Inquiry 2017–2030 — price series and offers to domestic buyers",
        url: "https://www.accc.gov.au/inquiries-and-consultations/gas-inquiry-2017-30",
      },
    ],
    votes: { n: 7, agree: 6, well: 6 },
  },
  {
    key: "E-adgsm",
    title: "The Australian Domestic Gas Security Mechanism, in force since 2017, already lets the government limit LNG exports when a domestic shortfall is forecast",
    oneLiner: "An export-control lever already exists; the question is whether it is the right one.",
    body: "The mechanism allows the minister to require exporters to find offsetting domestic supply, or restrict exports, in a year the market operator forecasts a shortfall. It has been reformed to allow quarterly rather than annual triggering, but it has never been formally activated.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ENERGY,
    context:
      "The mechanism was the government's answer to the 2017 price spike and was offered as the alternative to reservation. Its existence is the main reason reservation advocates are asked what their policy adds.",
    disagreement:
      "Its existence is undisputed. Reservation advocates argue it addresses volume, not price, and only in a declared shortfall; defenders argue its threat has been enough to secure supply agreements without the costs of reservation.",
    evidence: [
      {
        type: "Legal text",
        citation: "Customs (Prohibited Exports) Regulations 1958, Division 6 — Australian Domestic Gas Security Mechanism",
      },
    ],
    votes: { n: 6, agree: 5, well: 5 },
  },
  {
    key: "E-market-working",
    title: "Higher east-coast gas prices are the market working: they signal scarcity and speed up the shift away from gas",
    oneLiner: "If gas is scarce and the grid must decarbonise anyway, a high price is doing the right job.",
    body: "Reservation holds domestic prices below the international price, which encourages continued gas use and discourages the electrification and efficiency that the energy transition requires. A price that reflects scarcity moves households and industry off gas faster than any policy could.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: ENERGY,
    context:
      "This argument treats a high price as useful information: it tells producers to supply more and users to switch. It accepts that some users pay more in the meantime.",
    disagreement:
      "Critics answer that the burden of the signal falls on manufacturers and low-income households who cannot electrify quickly, and that transition policy should not be run through the gas bill.",
    evidence: [],
    // Deliberately a "steelman": coherent and well made, agreed with by few.
    votes: { n: 6, agree: 1, well: 5 },
  },

  // ---------------------------------------------------------------------------
  // Debate 3 — negative gearing
  // ---------------------------------------------------------------------------
  {
    key: "R-negative-gearing",
    title: "Negative gearing should stay limited to newly built homes",
    oneLiner: "The change became law in June 2026. From July 2027 only new builds can be negatively geared, existing investors keep the concession, and the capital gains discount changes too. Should it stay?",
    body: "The law passed on 25 June 2026. It restricts negative gearing to newly built residential property for investments made after budget night, 12 May 2026, with effect from 1 July 2027. It also replaces the 50 per cent capital gains discount with an inflation-based discount and a 30 per cent floor. Investors who bought before budget night can keep negatively gearing those properties.",
    type: "PROPOSAL",
    evidenceStrength: "STRONG",
    tags: [...HOUSING, "TAX"],
    stage: { stage: "DECIDED", note: "The law has passed and starts on 1 July 2027. The Coalition has promised to repeal it.", reviewOn: "2027-07-01" },
    positions: [
      { group: "labor", stance: "SUPPORTS", summary: "Wrote and passed the change.", asOf: "2026-06-25", source: "Australian Broker", url: "https://www.brokernews.com.au/news/breaking-news/negative-gearing-and-cgt-overhaul-becomes-law-289572.aspx" },
      { group: "greens", stance: "SUPPORTS", summary: "Voted for it.", asOf: "2026-06-25", source: "Australian Broker", url: "https://www.brokernews.com.au/news/breaking-news/negative-gearing-and-cgt-overhaul-becomes-law-289572.aspx" },
      { group: "coalition", stance: "CONTRADICTS", summary: "Has promised to repeal the property tax changes.", asOf: "2026-05-13", source: "The Nightly", url: "https://thenightly.com.au/politics/federal-budget-chalmers-braced-for-liar-accusations-as-coalition-pledges-to-repeal-property-tax-changes-c-22279880" },
      { group: "oneNation", stance: "CONTRADICTS", summary: "Would allow it on new and existing homes, for up to two properties an investor.", asOf: "2026-10-19", source: "The Nightly", url: "https://thenightly.com.au/politics/pauline-hanson-declares-one-nation-will-reverse-labors-budget-taxes-and-restore-negative-gearing-c-23040418" },
      { group: "propertyCouncil", stance: "CONTRADICTS", summary: "Says it will shrink investment and the supply of new homes.", asOf: "2026-06-15", source: "Property Council", url: "https://www.propertycouncil.com.au/media-releases/property-council-opening-statement-tax-hikes-will-shrink-investment-confidence-and-new-project-supply" },
    ],
    context:
      "Australia is unusual in letting rental losses offset wage income without limit. With the capital gains discount introduced in 1999, this made a loss-making rental a tax-effective way to hold an appreciating asset ([Wikipedia](https://en.wikipedia.org/wiki/Negative_gearing_in_Australia)). The concession was quarantined in 1985 and restored in 1987; a new-builds-only policy lost the 2016 and 2019 elections; the prime minister ruled out changes during the 2025 campaign.\n\nIn February 2026 Treasury was [reported to be modelling options](https://www.abc.net.au/news/2026-02-27/labor-not-ruling-out-negative-gearing-changes/106395074). The May budget adopted new-builds-only with grandfathering. Treasury's secretary told the Senate the measures mainly [change who owns housing](https://thenightly.com.au/politics/jenny-wilkinson-says-labor-tax-changes-will-reallocate-housing-as-investors-pull-back-c-22353594) rather than how much is built; the property industry's commissioned modelling forecasts higher rents and fewer homes. The [bill passed](https://www.brokernews.com.au/news/breaking-news/negative-gearing-and-cgt-overhaul-becomes-law-289572.aspx) on 25 June 2026 with Greens support.\n\nThe market has turned since the budget. The government's [December 2026 update](https://budget.gov.au/content/myefo/download/myefo-2026-27.pdf) says house prices have fallen 8.5 per cent from their peak earlier in the year. The Reserve Bank raised interest rates five times in the same year, and most economists say it is [too early to separate the two effects](https://www.abc.net.au/news/2026-12-02/the-charts-that-tell-the-story-of-falling-house-prices/107448646).",
    disagreement:
      "Supporters say the concession favours investors over first-home buyers; Grattan estimated in 2016 that winding it back alongside the capital gains discount would lower prices by about 2 per cent. Opponents say investors will leave and rents will rise. Treasury puts the rent rise at under $2 a week, the property industry's modelling at about $9. Some reformers also object that existing investors keep the concession indefinitely.",
    evidence: [
      {
        type: "Journalism",
        citation: "Australian Broker, 'Negative gearing and CGT overhaul becomes law', June 2026",
        url: "https://www.brokernews.com.au/news/breaking-news/negative-gearing-and-cgt-overhaul-becomes-law-289572.aspx",
      },
      {
        type: "Primary source",
        citation: "Treasury Laws Amendment (Tax Reform No. 1) Bill 2026 — second reading debate, House of Representatives, 3 June 2026",
        url: "https://www.openaustralia.org.au/debates/?id=2026-06-03.112.2&m=567",
      },
      {
        type: "Journalism",
        citation: "The Nightly, 'Jenny Wilkinson says Labor tax changes will reallocate housing as investors pull back', 29 May 2026",
        url: "https://thenightly.com.au/politics/jenny-wilkinson-says-labor-tax-changes-will-reallocate-housing-as-investors-pull-back-c-22353594",
      },
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Hot property: negative gearing and capital gains tax reform (2016)",
        url: "https://grattan.edu.au/report/hot-property/",
      },
    ],
    timeline: [
      { label: "1985", text: "Rental losses are quarantined so they can only be offset against rental income." },
      { label: "1987", text: "Quarantining is reversed after rents rise in Sydney and Perth." },
      { label: "1999", text: "The capital gains tax discount is introduced, increasing the appeal of loss-making property investment." },
      { label: "2016 & 2019", text: "A federal opposition takes a new-builds-only policy to two elections and loses both." },
      { label: "2025", text: "During the election campaign the prime minister rules out changes to negative gearing." },
      { label: "Feb 2026", text: "Treasury is reported to be modelling a two-property cap and a lower capital gains discount; the government does not rule out change." },
      { label: "12 May 2026", text: "The budget restricts negative gearing to new builds from 1 July 2027 and replaces the 50 per cent CGT discount, grandfathering existing investors." },
      { label: "Jun 2026", text: "The bill is debated in the House and examined by a Senate inquiry; industry modelling and Treasury disagree on rents." },
      { label: "25 Jun 2026", text: "Parliament passes the bill with Greens support." },
      { label: "Dec 2026", text: "House prices are 8.5 per cent below their peak earlier in the year. New loans to investors fell by almost a third in the September quarter." },
      { label: "1 Jul 2027", text: "The negative gearing and capital gains changes are due to take effect." },
    ],
    voices: [
      { title: "The charts that tell the story of a 40-year record drop in house prices", outlet: "ABC News", author: "Tom Crowley and Madi Chwasta", url: "https://www.abc.net.au/news/2026-12-02/the-charts-that-tell-the-story-of-falling-house-prices/107448646", kind: "explainer", stance: "MIXED", publishedOn: "2026-12-02" },
      { title: "Voters back what economists know: Chalmers' tax changes are working", outlet: "The New Daily", author: "Matt Grudnoff", url: "https://www.thenewdaily.com.au/federal-budget/2026/12/10/voters-support-house-price-fall", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2026-12-10", newArgument: "Most people want house prices to fall, so a fall is the policy working and not a cost of it." },
      { title: "Negative gearing tax breaks could finally be tightened in the May budget. What options are on the table?", outlet: "The Conversation", author: "Rachel Ong ViforJ", url: "https://theconversation.com/negative-gearing-tax-breaks-could-finally-be-tightened-in-the-may-budget-what-options-are-on-the-table-281020", kind: "explainer", stance: "SUPPORTS", publishedOn: "2026-04-27" },
      { title: "Negative gearing reforms expose a new housing trap", outlet: "Independent Australia", author: "Ha Nguyen", url: "https://independentaustralia.net/politics/politics-display/negative-gearing-reforms-expose-a-new-housing-trap,21392", kind: "op-ed", stance: "MIXED", publishedOn: "2026-08-06", newArgument: "Letting existing investors keep the concession gives them a reason never to sell.", votes: { n: 4, agree: 3, well: 3, fresh: 3 } },
      { title: "Labor not ruling out negative gearing changes", outlet: "ABC News", author: "Tom Crowley", url: "https://www.abc.net.au/news/2026-02-27/labor-not-ruling-out-negative-gearing-changes/106395074", kind: "report", stance: "MIXED", publishedOn: "2026-02-27" },
      { title: "Jenny Wilkinson says Labor tax changes will reallocate housing as investors pull back", outlet: "The Nightly", author: "Katina Curtis", url: "https://thenightly.com.au/politics/jenny-wilkinson-says-labor-tax-changes-will-reallocate-housing-as-investors-pull-back-c-22353594", kind: "report", stance: "MIXED", publishedOn: "2026-05-29", votes: { n: 3, agree: 2, well: 3 } },
      { title: "Hot property: negative gearing and capital gains tax reform", outlet: "Grattan Institute", author: "John Daley and Danielle Wood", url: "https://grattan.edu.au/report/hot-property/", kind: "report", stance: "SUPPORTS", votes: { n: 5, agree: 4, well: 5 } },
      { title: "Opening statement to the Senate inquiry: tax hikes will shrink investment, confidence and new project supply", outlet: "Property Council of Australia", author: "Mike Zorbas", url: "https://www.propertycouncil.com.au/media-releases/property-council-opening-statement-tax-hikes-will-shrink-investment-confidence-and-new-project-supply", kind: "submission", stance: "CONTRADICTS", publishedOn: "2026-06-15", votes: { n: 3, agree: 1, well: 2 } },
      { title: "Changes to negative gearing bad news for new housing", outlet: "Property Council of Australia", url: "https://www.propertycouncil.com.au/uncategorized/changes-to-negative-gearing-bad-news-for-new-housing", kind: "op-ed", stance: "CONTRADICTS" },
      { title: "Tax changes could cut 45,000 homes and push up rents, industry leaders warn", outlet: "Elite Agent", author: "Catherine Nikas-Boulos", url: "https://eliteagent.com/tax-changes-could-cut-45000-homes-and-push-up-rents-industry-leaders-warn", kind: "report", stance: "CONTRADICTS", publishedOn: "2026-03-24" },
      { title: "Treasury modelling of negative gearing and a cap at two properties", outlet: "Property Investment Professionals of Australia", url: "https://pipa.asn.au/negative-gearing-law-changes-effects/", kind: "blog", stance: "CONTRADICTS", publishedOn: "2026-03-14" },
      { title: "Second reading debate, Treasury Laws Amendment (Tax Reform No. 1) Bill 2026", outlet: "Parliament of Australia (via OpenAustralia)", url: "https://www.openaustralia.org.au/debates/?id=2026-06-03.112.2&m=567", kind: "speech", stance: "MIXED", publishedOn: "2026-06-03" },
    ],
    votes: { n: 14, agree: 8, well: 9 },
  },
  {
    key: "H-investor-loans-established",
    title: "The large majority of investor housing loans finance established dwellings rather than new construction",
    oneLiner: "If the concession is meant to add rental supply, most of it is going to homes that already exist.",
    body: "Lending data published monthly by the Bureau of Statistics shows investor loans for the construction or purchase of new dwellings are a small fraction of total investor lending. Most investor borrowing buys existing homes, where it competes directly with owner-occupiers.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: HOUSING,
    context:
      "This is the core factual plank of the new-builds-only proposal: it concedes that investment in new housing is valuable and argues the current concession is not producing it.",
    disagreement:
      "The figures are not contested. Defenders of the concession respond that buying an established home and renting it out still adds to the rental stock, even if not to the total stock.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Lending Indicators — investor housing finance by purpose",
        url: "https://www.abs.gov.au/statistics/economy/finance/lending-indicators/latest-release",
      },
    ],
    votes: { n: 9, agree: 8, well: 8 },
  },
  {
    key: "H-ng-materially-affordable",
    title: "Limiting negative gearing to new builds would make housing materially more affordable",
    oneLiner: "Removing the tax advantage for investors in existing homes would take heat out of the market first-home buyers compete in.",
    body: "Investors and first-home buyers bid for the same established dwellings. Removing a concession available only to one side would, proponents argue, shift enough demand to make a visible difference to prices and to who wins at auction.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    context:
      "This is the claim most proponents actually care about. It is separated here from the proposal itself because one can support the proposal on fairness grounds while accepting the price effect would be small. Prices have fallen since the May 2026 budget by much more than Treasury or Grattan predicted, but interest rates rose five times in the same year.",
    disagreement:
      "The best available modelling finds a price effect of a few per cent. Whether that is 'material' is partly a judgement, and partly depends on whether one counts the effect on who buys rather than just on price.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Hot property: negative gearing and capital gains tax reform (2016) — modelled price effects",
        url: "https://grattan.edu.au/report/hot-property/",
      },
    ],
    votes: { n: 8, agree: 4, well: 4 },
  },
  {
    key: "H-grattan-two-percent",
    title: "Grattan Institute modelling found that limiting negative gearing and halving the capital gains discount would lower house prices by about 2 per cent",
    oneLiner: "The most-cited independent estimate puts the price effect in the low single digits.",
    body: "Grattan's 2016 analysis estimated that both reforms together would reduce prices by roughly 2 per cent and reduce the share of homes bought by investors, with little effect on rents. It is the figure most often quoted on both sides.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: HOUSING,
    context:
      "A single number does a lot of work in this debate. Supporters of reform cite it to show rents would not spike; opponents of reform cite the same number to show the price effect is too small to justify the change.",
    disagreement:
      "The estimate is accepted as a fair reading of the report. The argument is about what it implies, and whether a decade of further price growth has changed the magnitude.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Hot property: negative gearing and capital gains tax reform (2016), chapter 5",
        url: "https://grattan.edu.au/report/hot-property/",
      },
    ],
    votes: { n: 8, agree: 7, well: 7 },
  },
  {
    key: "H-rents-rise",
    title: "Winding back negative gearing would push rents up as investors leave the market",
    oneLiner: "Fewer landlords means fewer rentals, and fewer rentals means higher rents.",
    body: "If the after-tax return on rental property falls, some investors will sell and fewer will buy. Opponents of reform argue that the resulting withdrawal of rental stock would raise rents for the tenants the policy is meant to help.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: HOUSING,
    context:
      "This was the central argument of the campaigns against reform in 2016 and 2019, and the main reason governments left the concession alone from 1987 until 2026. The new law starts on 1 July 2027, so what has happened to rents so far is an early sign and not a test.",
    disagreement:
      "Reform advocates answer that a home sold by an investor is usually bought by an owner-occupier who was renting, so the rental stock and the number of renters fall together. The empirical record from 1985–87 is read differently by each side.",
    evidence: [],
    votes: { n: 9, agree: 4, well: 5 },
  },
  {
    key: "H-investor-loans-fell",
    title: "New loans to property investors fell by almost a third in the September 2026 quarter",
    oneLiner: "It was the largest quarterly fall on record. Loans to first-home buyers fell much less.",
    body: "The number of new loans to investors fell 30.6 per cent, to 35,301. Loans to first-home buyers fell 8.6 per cent, and their share of new loans rose to 23.7 per cent, from 20.4 per cent at the end of 2025.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TAX"],
    context: `The Reserve Bank governor said the tax changes were [part of the reason](https://khanlist.com/story/investor-activity-through-the-floor-says-bullock-a460f3cb). Interest rates also rose five times in 2026.`,
    disagreement: "Nobody disputes the fall. Supporters of the tax change say it leaves more homes for people who will live in them. Opponents say fewer investors will mean fewer homes to rent.",
    evidence: [
      { type: "Journalism", citation: "Mina Martin, Australian Broker, 25 November 2026 — Australian Bureau of Statistics lending figures", url: "https://www.brokernews.com.au/news/breaking-news/firsthome-buyer-share-climbs-to-23-7-as-investors-retreat-290375.aspx" },
      { type: "Primary source", citation: "Cotality, Monthly Housing Chart Pack, December 2026 — value of investor lending, down 32.3 per cent", url: "https://www.cotality.com/au/insights/articles/monthly-housing-chart-pack-december-2026" },
    ],
  },
  {
    key: "H-rent-growth-slowed",
    title: "Rents have grown more slowly since the negative gearing change was passed",
    oneLiner: "Annual growth went from about 6 per cent in mid-2026 to 4.7 per cent in November.",
    body: "Cotality's figures show rents rose 4.7 per cent in the year to November 2026, down from 6 per cent in the middle of the year. SQM Research counted 1.6 per cent of rentals as vacant in November, the highest since December 2021.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    context: "The change does not start until 1 July 2027, and people who already owned a rental keep the concession. Population growth also slowed over the same months, which reduces demand for rentals.",
    disagreement: "Supporters of the change say the predicted jump in rents has not come. Opponents say it is too early, because fewer investors buying now means fewer rentals later.",
    evidence: [
      { type: "Primary source", citation: "Cotality, Monthly Housing Chart Pack, December 2026 — national rents", url: "https://www.cotality.com/au/insights/articles/monthly-housing-chart-pack-december-2026" },
      { type: "Journalism", citation: "Landlord Weekly, 20 December 2026 — SQM Research vacancy rates for November", url: "https://www.landlordweekly.com/articles/rental-vacancy-rate-1-6-percent-november-2026" },
    ],
    voices: [
      { title: "Australia's rental market has turned", outlet: "MacroBusiness", author: "Leith van Onselen", url: "https://www.macrobusiness.com.au/2026/12/australias-rental-market-has-turned/", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2026-12-23" },
    ],
  },
  {
    key: "H-rates-not-tax",
    title: "Interest rate rises did more than the tax change to bring house prices down in 2026",
    oneLiner: "The Reserve Bank raised rates five times that year. The government says this was the main cause.",
    body: "Higher rates cut how much every buyer can borrow, not only investors. The Treasurer says prices began to fall before the budget was announced. Treasury expected the tax change to slow price growth by about 2 per cent over a few years, much less than the fall that followed.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "ECONOMY"],
    context: "The cash rate reached 4.85 per cent in November 2026, the highest since 2008. The governor has said both the budget and the bank's decisions played a part.",
    disagreement: "The government and some economists point to rates. Others say the record fall in lending to investors shows the tax change did much of the work. Most economists say it is too early to tell.",
    evidence: [
      { type: "Journalism", citation: "Tom Crowley and Madi Chwasta, ABC News, 2 December 2026 — causes given by the government, economists and the Reserve Bank", url: "https://www.abc.net.au/news/2026-12-02/the-charts-that-tell-the-story-of-falling-house-prices/107448646" },
      { type: "Journalism", citation: "The Sydney Morning Herald, via KhanList, 4 December 2026 — statements by Jim Chalmers", url: "https://khanlist.com/story/we-want-to-make-it-easier-chalmers-stands-by-budget-changes-08c2ea00" },
    ],
  },
  {
    key: "H-quarantine-1985",
    title: "When negative gearing was quarantined in 1985–87, rents rose sharply in Sydney and Perth but not in other capitals",
    oneLiner: "The one time Australia tried this, the rent effect showed up in two cities with tight vacancy and nowhere else.",
    body: "Real rents rose strongly in Sydney and Perth during the quarantine period, which is the episode usually cited as proof that rents would spike. Rents in Melbourne, Brisbane and Adelaide were flat or fell in real terms over the same period, which suggests local vacancy rates, not the tax change, drove the increases.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    context:
      "Two years of data from forty years ago carry an unusual amount of weight in this debate because they are the only natural experiment available.",
    disagreement:
      "The city-level figures are agreed. Whether they exonerate the tax change, or merely show it interacted with local conditions, is the dispute.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Hot property (2016) — discussion of the 1985–87 quarantine and capital-city rents",
        url: "https://grattan.edu.au/report/hot-property/",
      },
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Consumer Price Index — rents component by capital city, 1985–1988",
      },
    ],
    votes: { n: 6, agree: 4, well: 5 },
  },
  {
    key: "H-treasury-rent",
    title: "Treasury estimates the 2026 changes would raise rents by less than $2 a week for a household on the median rent",
    oneLiner: "The official estimate of the rent effect is small.",
    body: "Treasury's budget modelling puts the rent effect of restricting negative gearing and reworking the capital gains discount at under $2 a week at the median, and estimates about 35,000 fewer homes over a decade, more than offset in its view by the budget's supply measures. Its secretary told the Senate the measures mainly shift ownership from investors to owner-occupiers.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: [...HOUSING, "TAX"],
    context:
      "Treasury's number is the government's answer to the rent objection. It is an estimate of a policy not yet in force, so it is a fact about the modelling rather than about rents.",
    disagreement:
      "The industry's modellers say Treasury understates investor withdrawal; Treasury says the industry's model assumes investors leave and nobody buys the homes they sell.",
    evidence: [
      {
        type: "Journalism",
        citation: "The Nightly, 29 May 2026 — Treasury figures and secretary Jenny Wilkinson's evidence",
        url: "https://thenightly.com.au/politics/jenny-wilkinson-says-labor-tax-changes-will-reallocate-housing-as-investors-pull-back-c-22353594",
      },
    ],
    votes: { n: 6, agree: 4, well: 5 },
  },
  {
    key: "H-industry-modelling",
    title: "Modelling commissioned by the property industry forecasts rents about $9 a week higher and roughly 8,700 fewer homes by 2030 under the changes",
    oneLiner: "The competing estimate, from groups that opposed the change.",
    body: "Qaive and Tulipwood Economics, commissioned by Master Builders Australia, the Property Council and the Real Estate Institute, forecast rents about $9 a week higher once the changes take effect, several times Treasury's figure, and about 8,700 fewer dwellings by 2029–30. The same modelling credits the budget's supply measures with far fewer homes than Treasury does.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TAX"],
    context:
      "Commissioned by opponents of the change and rated moderate for that reason. It is the number behind the industry's Senate evidence.",
    disagreement:
      "Supporters of the change say the model assumes sold rentals vanish rather than becoming owner-occupied homes; the industry says Treasury assumes frictionless substitution.",
    evidence: [
      {
        type: "Journalism",
        citation: "The Nightly, 29 May 2026 — Qaive/Tulipwood modelling for MBA, Property Council and REIA",
        url: "https://thenightly.com.au/politics/jenny-wilkinson-says-labor-tax-changes-will-reallocate-housing-as-investors-pull-back-c-22353594",
      },
      {
        type: "Journalism",
        citation: "Elite Agent, 'Tax changes could cut 45,000 homes and push up rents, industry leaders warn', 2026",
        url: "https://eliteagent.com/tax-changes-could-cut-45000-homes-and-push-up-rents-industry-leaders-warn",
      },
    ],
    votes: { n: 5, agree: 2, well: 3 },
  },
  {
    key: "H-grandfathering-timid",
    title: "Grandfathering existing investors indefinitely keeps the concession alive on most of the housing stock for decades",
    oneLiner: "An argument that the change is too timid, made from the reform side.",
    body: "Because anyone negatively gearing before budget night keeps the concession for as long as they hold the property, the change bites only on future purchases of established homes. A government member in the House debate urged phasing out the deduction on existing properties over seven years instead.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TAX"],
    context:
      "Grandfathering is the price of the policy's politics: it protects every current investor. The cost is that the measured effects, on prices and on the budget, arrive slowly.",
    disagreement:
      "Supporters of grandfathering say retrospective change would be unfair and would trigger the forced sales the rent objection fears; critics say a dated phase-out is neither.",
    evidence: [
      {
        type: "Primary source",
        citation: "House of Representatives debate, 3 June 2026 — call for a seven-year phase-out on existing properties",
        url: "https://www.openaustralia.org.au/debates/?id=2026-06-03.112.2&m=567",
      },
    ],
    votes: { n: 5, agree: 3, well: 4 },
  },
  {
    key: "H-private-landlords",
    title: "Private landlords supply the large majority of Australia's rental housing",
    oneLiner: "Social and institutional housing is a small share; most renters rent from an individual.",
    body: "Census tenure data shows that most rented dwellings are owned by private individuals rather than by governments, community housing providers or institutional investors. Any policy that changes individual investors' behaviour therefore acts on most of the rental stock.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: HOUSING,
    context:
      "Australia's rental market is unusual in how little of it is institutional. This shapes every argument about investor incentives: there is no large alternative landlord class to absorb a change in individual investors' behaviour.",
    disagreement:
      "Some say relying on individual landlords is a reason to protect their incentives. Others call it a weakness that should be fixed directly.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Census of Population and Housing — tenure and landlord type",
        url: "https://www.abs.gov.au/census",
      },
    ],
    votes: { n: 6, agree: 5, well: 5 },
  },
  {
    key: "H-foreign-buyers",
    title: "Foreign buyers push up the price of new homes",
    oneLiner: "Overseas buyers add demand in the market where first-home buyers and investors also compete.",
    body: "Foreign buyers have mostly been limited to new homes, so their demand is concentrated there. Supporters of this claim say that extra demand raises prices in the areas where those homes are built, and that official figures miss purchases made through local relatives or companies.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    context:
      "Foreign buyers are already restricted to new dwellings and pay additional duties and fees. The argument is about how much their purchases still add to prices.",
    disagreement:
      "Critics point to the regulator's own figures on the volume of approved foreign purchases and argue they are too small to drive a national market. Supporters argue the official figures understate purchases made through local intermediaries.",
    evidence: [
      {
        type: "Official report",
        citation: "Wokker and Swieringa, Foreign Investment and Residential Property Price Growth, Australian Treasury — postcodes with more approvals had faster price growth",
        url: "https://treasury.gov.au/publication/foreign-investment-and-residential-property-price-growth",
      },
    ],
    // Deliberately in the Partisan quadrant: popular, and rated as poorly made.
    votes: { n: 8, agree: 6, well: 2 },
  },
  {
    key: "H-middle-income",
    title: "Most negatively geared investors have taxable incomes below $100,000",
    oneLiner: "Tax office data is cited to show the concession is used mainly by middle earners, not the wealthy.",
    body: "Tax statistics show that the majority of individuals reporting a net rental loss have taxable incomes under $100,000. Defenders of the concession cite this to argue it is a middle-class saving tool rather than a tax break for the rich.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    context:
      "This claim has been reverted repeatedly because 'income' is doing contested work. Taxable income is measured after the rental loss is deducted, so a high earner with a large loss appears as a middle earner. Measured by total income before deductions, the distribution tilts upward.",
    disagreement:
      "Both readings of the tax data are accurate; they measure different things. The dispute is over which measure the claim should use, and whether the claim as worded misleads.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Taxation Office, Taxation statistics — individuals by taxable income range, net rent",
        url: "https://www.ato.gov.au/about-ato/research-and-statistics/in-detail/taxation-statistics",
      },
    ],
    votes: { n: 7, agree: 3, well: 3 },
    contested: {
      reason:
        "Three reverts by different users inside 24 hours, over whether 'income' means taxable income after deductions or total income before them. Edits from non-moderators queue for review until the quiet period ends.",
      hoursAgo: 6,
      revertedBy: ["demo-user-a", "demo-user-b", "demo-user-c"],
    },
  },
  {
    key: "H-second-home-value",
    title: "The tax system should not treat buying a second home more favourably than buying a first",
    oneLiner: "A fairness claim, independent of any price effect.",
    body: "An owner-occupier cannot deduct mortgage interest; an investor can deduct it against wages. Proponents argue that whatever the market effect, a tax system that rewards the purchase of a second home over a first is backwards.",
    type: "VALUE",
    evidenceStrength: "NONE",
    tags: [...HOUSING, "TAX"],
    context:
      "This is the argument that remains if every empirical claim in the debate is conceded to the other side. It is a claim about what the tax system should express, not about what it causes.",
    disagreement:
      "Opponents answer that the deduction is for the cost of earning assessable rental income, consistent with how every other business expense is treated, and that singling out property is the real unfairness.",
    evidence: [],
    votes: { n: 8, agree: 6, well: 5 },
  },

  // ---------------------------------------------------------------------------
  // Debate 4 — migration cap
  // ---------------------------------------------------------------------------
  {
    key: "R-migration",
    title: "Australia should reduce net overseas migration",
    oneLiner: "All three biggest parties now promise a lower number. They disagree about how low, how fast and who would miss out.",
    body: "Net overseas migration is arrivals minus departures of people who stay, or leave, for at least twelve months. It averaged just over 200,000 a year in the decade before the pandemic, passed 500,000 in 2022–23 and was 286,410 in the year to June 2026. This debate asks whether it should come down further because of government decisions. The parties' numbers are argued separately, under Ways of doing this.",
    type: "PROPOSAL",
    evidenceStrength: "MODERATE",
    tags: ["IMMIGRATION", ...HOUSING],
    stage: { stage: "OPEN", note: "Each party has a number and none is law. The next budget will update the forecasts.", reviewOn: "2027-05-31" },
    positions: [
      { group: "labor", stance: "SUPPORTS", summary: "Expects the number to fall to 245,000 in 2026–27 and 225,000 a year after that.", asOf: "2026-12-17", source: "InDaily (AAP)", url: "https://www.indailysa.com.au/news/just-in/2026/12/17/net-migration-falls-to-lowest-level-since-pandemic" },
      { group: "coalition", stance: "SUPPORTS", summary: "100,000 a year for two years, then 130,000, then 160,000.", asOf: "2026-10-06", source: "The Nightly", url: "https://thenightly.com.au/australia/coalition-immigration-policy-what-angus-taylors-migration-cuts-mean-for-you-c-22975122" },
      { group: "oneNation", stance: "SUPPORTS", summary: "More departures than arrivals for three years, then 130,000 a year.", asOf: "2026-10-14", source: "The Conversation", url: "https://theconversation.com/australia-has-3-competing-migration-policies-the-problem-none-are-based-in-evidence-293945" },
      { group: "greens", stance: "CONTRADICTS", summary: "Does not propose a cut. Would raise the humanitarian intake to 50,000 a year.", asOf: "2026-06-19", source: "SBS News", url: "https://www.sbs.com.au/news/article/migration-policy-labor-coalition-greens-one-nation/7dsd8r7y9" },
    ],
    context:
      "Australia sets an annual permanent migration program but does not directly cap [net overseas migration](https://www.abs.gov.au/statistics/people/population/overseas-migration/latest-release), most of which is temporary: students, working-holiday makers and temporary skilled workers. The post-pandemic rebound pushed net migration above 500,000 in 2022–23. At the 2025 election the Coalition pledged to cut it to 160,000. It [now proposes](https://thenightly.com.au/australia/coalition-immigration-policy-what-angus-taylors-migration-cuts-mean-for-you-c-22975122) 100,000 a year for two years, rising to 160,000 by the fourth. One Nation proposes more departures than arrivals for three years, then a cap of 130,000. The [May 2026 budget](https://kpmg.com/xx/en/our-insights/gms-flash-alert/2026/flash-alert-2026-124.html) forecasts 295,000 for 2025–26, 245,000 for 2026–27 and 225,000 a year from 2027–28. The [December budget update](https://www.sbs.com.au/news/article/treasurer-jim-chalmers-announces-savings-in-the-mid-year-economic-and-fiscal-outlook/m1dhowkqi) kept the later figures.\n\nAll three plans rely on fewer international students or their families. A [2026 planning level of 295,000](https://theconversation.com/australias-student-caps-will-ease-up-in-2026-but-times-will-still-be-tough-for-international-education-262521) new students applies through visa-processing 'slow lanes' because the Senate rejected legislated caps in 2024; the Coalition proposes 240,000; and from [2 October 2026](https://www.ed.events/post/international-students-australias-intensifying-migration-debate) most student visa applicants may no longer bring partners or children.",
    disagreement: "Supporters of a cut say it would ease pressure on housing and services. Opponents say the number is already falling, and that going further would cost skills, income and export revenue and speed up decline in regional towns. People who want a cut also disagree about its size, and about whether students, other temporary workers or the permanent program should carry it.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Overseas Migration — net overseas migration, annual",
        url: "https://www.abs.gov.au/statistics/people/population/overseas-migration/latest-release",
      },
      {
        type: "Official report",
        citation: "Centre for Population, Population Statement — migration projections and components",
        url: "https://population.gov.au/",
      },
    ],
    timeline: [
      { label: "2010s", text: "Net overseas migration runs at roughly 200,000 to 250,000 a year, driven mainly by students and temporary workers." },
      { label: "2020–21", text: "Borders close. Net migration turns negative for the first time since the Second World War." },
      { label: "2022–23", text: "Reopened borders produce a record intake above 500,000 as students and temporary workers return." },
      { label: "Nov 2024", text: "The Senate rejects legislated international student caps; the government moves to 'planning levels' enforced through visa processing." },
      { label: "May 2025", text: "The Coalition takes a pledge to cut net migration to 160,000 to the election and loses." },
      { label: "Aug 2025", text: "The 2026 planning level for new international students is set at 295,000, up from 270,000." },
      { label: "May 2026", text: "The budget forecasts net overseas migration of 245,000 in 2026–27 and 225,000 a year from 2027–28." },
      { label: "2 Oct 2026", text: "Student visa changes limit onshore applications and bar most applicants from bringing partners or children." },
      { label: "Oct 2026", text: "The Coalition proposes net migration of 100,000 a year for two years, rising to 160,000 by year four. One Nation has proposed net-negative migration for three years, then a 130,000 cap." },
      { label: "17 Dec 2026", text: "Official figures show net migration of 44,702 in the June quarter, the lowest since late 2021, and 286,410 over the year." },
    ],
    voices: [
      { title: "Australia has 3 competing migration policies. The problem? None are based in evidence", outlet: "The Conversation", author: "Peter McDonald", url: "https://theconversation.com/australia-has-3-competing-migration-policies-the-problem-none-are-based-in-evidence-293945", kind: "explainer", stance: "MIXED", publishedOn: "2026-10-14", votes: { n: 5, agree: 4, well: 4, fresh: 2 } },
      { title: "The migration debate has a big blind spot: much of regional Australia is shrinking", outlet: "The Conversation", author: "Stewart Lockie, Nick Osbaldiston and Rana Dadpour", url: "https://theconversation.com/the-migration-debate-has-a-big-blind-spot-much-of-regional-australia-is-shrinking-293692", kind: "explainer", stance: "CONTRADICTS", publishedOn: "2026-10-07", newArgument: "A national cut aimed at city housing would shrink regional towns that already struggle.", votes: { n: 5, agree: 4, well: 5, fresh: 4 } },
      { title: "Net migration falls to lowest level since pandemic", outlet: "InDaily (AAP)", author: "AAP", url: "https://www.indailysa.com.au/news/just-in/2026/12/17/net-migration-falls-to-lowest-level-since-pandemic", kind: "news", stance: "MIXED", publishedOn: "2026-12-17" },
      { title: "Australia's migration intake has fallen to its lowest level in years", outlet: "SBS News (AAP)", url: "https://www.sbs.com.au/news/article/net-overseas-migration-falls/vvq51ekql", kind: "news", stance: "MIXED", publishedOn: "2026-12-19" },
      { title: "Australia's student caps will ease up in 2026, but times will still be tough for international education", outlet: "The Conversation", author: "Andrew Norton, Monash University", url: "https://theconversation.com/australias-student-caps-will-ease-up-in-2026-but-times-will-still-be-tough-for-international-education-262521", kind: "explainer", stance: "MIXED", publishedOn: "2025-08-05", votes: { n: 3, agree: 2, well: 3 } },
      { title: "Don't blame migrants for the housing crisis", outlet: "Grattan Institute", author: "Brendan Coates", url: "https://grattan.edu.au/news/dont-blame-migrants-for-the-housing-crisis", kind: "op-ed", stance: "CONTRADICTS", publishedOn: "2023-05-22", votes: { n: 4, agree: 2, well: 3 } },
      { title: "Cutting permanent migration may make housing cheaper, but it will definitely make us poorer", outlet: "Grattan Institute", author: "Brendan Coates and Trent Wiltshire", url: "https://grattan.edu.au/news/cutting-permanent-migration-may-make-housing-cheaper-but-it-will-definitely-make-us-poorer/", kind: "op-ed", stance: "CONTRADICTS", publishedOn: "2024-06-11" },
      { title: "Slow migration to help renters", outlet: "Grattan Institute", author: "Brendan Coates and Trent Wiltshire", url: "https://grattan.edu.au/news/slow-migration-to-help-renters", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2023-11-28", votes: { n: 3, agree: 2, well: 3 } },
      { title: "Migration: the faulty forecast", outlet: "The New Daily", url: "https://www.thenewdaily.com.au/opinion/2026/01/25/migration-faulty-forecast", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2026-01-25" },
      { title: "The state of migration in Australia", outlet: "CEDA", url: "https://www.ceda.com.au/research-and-policy/research/population/the-state-of-migration-in-australia", kind: "report", stance: "MIXED" },
      { title: "International students caught in Australia's intensifying migration debate", outlet: "EdEvents News", url: "https://www.ed.events/post/international-students-australias-intensifying-migration-debate", kind: "report", stance: "CONTRADICTS", publishedOn: "2026-11-07" },
      { title: "Australia is expected to add another 1.4 million people over the next four years", outlet: "The Nightly", author: "Stephen Johnson", url: "https://thenightly.com.au/politics/australia/australia-is-expected-to-add-another-14-million-people-over-the-next-four-years-c-22273759", kind: "report", stance: "MIXED", publishedOn: "2026-05-12" },
    ],
    votes: { n: 18, agree: 9, well: 9 },
  },
  {
    key: "M-nom-double",
    title: "Net overseas migration in 2022–23 was roughly double the average of the decade before the pandemic",
    oneLiner: "The post-pandemic intake was far above any previous year.",
    body: "The Bureau of Statistics recorded net overseas migration above 500,000 in 2022–23, against an average of a little over 200,000 a year across 2010 to 2019. It was the largest annual intake on record by a wide margin.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["IMMIGRATION"],
    context:
      "The number is the starting point of the current debate, and both sides use it. It is cited by supporters of a cut as a sign the system is out of control and by opponents as a one-off.",
    disagreement:
      "Some read it as a new normal. Others read it as a rebound that will not be repeated.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Overseas Migration — net overseas migration by financial year",
        url: "https://www.abs.gov.au/statistics/people/population/overseas-migration/latest-release",
      },
    ],
    votes: { n: 8, agree: 7, well: 7 },
  },
  {
    key: "M-catch-up",
    title: "The 2022–23 surge largely reflected students and temporary workers returning after two years of closed borders",
    oneLiner: "Two cohorts arrived in one year because none arrived in the two before.",
    body: "Net migration was negative in 2020–21. When borders reopened, the students and temporary workers who would have come across two or three years arrived together, and departures were low because few had been in the country long enough to leave. The Centre for Population's projections show net migration falling back towards its long-run level without any change in policy.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["IMMIGRATION"],
    context:
      "This is the standard explanation of the record year and the government's own account of it. It matters because a cut justified by an exceptional year may be set with that year in mind.",
    disagreement:
      "People differ on how far and how fast the number falls on its own, and on whether the 2010s average was itself too high.",
    evidence: [
      {
        type: "Official report",
        citation: "Centre for Population, Population Statement — analysis of post-pandemic net overseas migration",
        url: "https://population.gov.au/",
      },
    ],
    votes: { n: 8, agree: 6, well: 6 },
  },
  {
    key: "M-cap-needs-student-cuts",
    title: "Cutting migration means large cuts to international student numbers",
    oneLiner: "Students are the biggest part of net migration, so a cut of any size falls mostly on them.",
    body: "Permanent visas are already capped and make up a minority of net migration. Most of the rest is students, followed by working-holiday makers and temporary skilled workers. Keeping the permanent program at its current size leaves students to carry most of any cut.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ["IMMIGRATION", "EDUCATION"],
    context:
      "Students are the largest temporary group, so any cut raises the question of how many fewer would come. That makes this claim central to whether a cut is worth its cost.",
    disagreement:
      "Some say the numbers leave no other way. Others say the cut could fall on other temporary visas or the permanent program, or that more departures would do part of the work.",
    evidence: [
      {
        type: "Official report",
        citation: "Centre for Population, Population Statement — components of net overseas migration by visa category",
        url: "https://population.gov.au/",
      },
      {
        type: "Official data",
        citation: "Department of Education, International education data and research — enrolments and commencements",
        url: "https://www.education.gov.au/international-education-data-and-research",
      },
    ],
    votes: { n: 7, agree: 5, well: 6 },
  },
  {
    key: "M-intl-ed-export",
    title: "International education is one of Australia's largest exports, worth tens of billions of dollars a year",
    oneLiner: "Fees and living expenses paid by overseas students rank with iron ore, coal and gas among export earners.",
    body: "The Bureau of Statistics counts spending by international students as a service export. Through the 2010s it grew to be Australia's largest services export and one of the top four exports overall, and it underwrites a large share of university research funding.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["EDUCATION", "ECONOMY"],
    context:
      "The export framing is how the sector describes itself and how the national accounts record it. Critics note that much of the spending is on rent and goods that would otherwise be consumed locally, and that the net benefit is smaller than the gross figure.",
    disagreement:
      "Some say the benefit goes to all Australians. Others say it goes mainly to universities. People also differ on how much a cut would cost.",
    evidence: [
      {
        type: "Official data",
        citation: "Department of Education, Education export income — financial year",
        url: "https://www.education.gov.au/international-education-data-and-research",
      },
    ],
    votes: { n: 7, agree: 6, well: 6 },
  },
  {
    key: "M-shortages",
    title: "Employers in health, aged care and construction report persistent shortages that skilled migration helps fill",
    oneLiner: "The government's own shortage list shows the same occupations year after year.",
    body: "Jobs and Skills Australia's annual occupation shortage list has consistently included nurses, aged-care workers, electricians, carpenters and other trades. Employers in those sectors argue that skilled and temporary migration is the only way to staff them at current wages and training rates.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["IMMIGRATION", "LABOUR"],
    context:
      "Shortage lists are the formal basis for skilled visa eligibility, which is why they feature in every migration debate. They record employers' reported difficulty hiring, not an independent measure of need.",
    disagreement:
      "Some say the lists show real scarcity. Others say wages are set too low to attract local workers, and the lists cannot tell the two apart.",
    evidence: [
      {
        type: "Official report",
        citation: "Jobs and Skills Australia, Occupation Shortage List",
        url: "https://www.jobsandskills.gov.au/",
      },
    ],
    votes: { n: 7, agree: 5, well: 4 },
  },
  {
    key: "M-skilled-minority",
    title: "Permanent skilled visas make up a minority of net overseas migration",
    oneLiner: "Students and other temporary entrants make up most of it, so a cut need not touch the skilled program.",
    body: "The permanent skilled stream is set each year in the budget and has run at roughly 130,000 to 140,000 places, many granted to people already in the country. Net overseas migration is several times larger and is driven mainly by temporary arrivals. The total could therefore fall without reducing the skilled intake.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["IMMIGRATION"],
    context:
      "The distinction between the permanent program, which the government sets, and net overseas migration, which it mostly does not, is lost in much public debate. It changes what a cap would actually cut.",
    disagreement:
      "Some say the skilled program can be left alone while the total falls. Others say it cannot, because many skilled visas go to former students.",
    evidence: [
      {
        type: "Official report",
        citation: "Centre for Population, Population Statement — net overseas migration by visa category",
        url: "https://population.gov.au/",
      },
    ],
  },
  {
    key: "M-take-jobs",
    title: "High migration weakens the pay and prospects of some local workers",
    oneLiner: "The effect is said to fall on particular jobs and industries, not on everyone.",
    body: "Employers who can recruit from overseas have less reason to train local workers or to raise pay to attract them. Any effect would be strongest where migrants and locals compete for the same entry-level jobs, even if the economy as a whole gains.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: ["IMMIGRATION", "LABOUR"],
    context:
      "This is a long-standing argument for lower migration. It usually concerns particular industries or lower-paid work rather than the whole economy.",
    disagreement:
      "Supporters say employers who can recruit overseas have less reason to train and pay local workers. Critics say the number of jobs is not fixed: migrants also spend, start businesses and fill roles that enable other jobs. People also disagree about whether low-wage local workers are affected differently.",
    evidence: [],
    // Deliberately in the Weak quadrant.
    votes: { n: 8, agree: 2, well: 1 },
  },
  {
    key: "M-entitled-to-decide",
    title: "A country is entitled to decide how many people it admits each year",
    oneLiner: "A claim about sovereignty, not about any particular number.",
    body: "Whatever the economic arguments, proponents hold that the size of the intake is a legitimate democratic decision, and that it is reasonable for the government to set a figure and manage the programs to meet it.",
    type: "VALUE",
    evidenceStrength: "NONE",
    tags: ["IMMIGRATION", "GOVERNANCE"],
    context:
      "This is an argument about who decides, rather than about what the number should be. It says the size of the intake is a democratic choice, whatever the economic case.",
    disagreement:
      "Supporters say voters should be able to set a limit and expect governments to meet it. Others say the principle does not tell us which number is right, or that it must be weighed against obligations to families, refugees and people already here.",
    evidence: [],
    votes: { n: 9, agree: 8, well: 5 },
  },
  {
    key: "M-budget-forecast",
    title: "The May 2026 budget forecasts net overseas migration falling to 245,000 in 2026–27 and 225,000 a year from 2027–28",
    oneLiner: "On these forecasts the number returns to its pre-pandemic range.",
    body: "Budget forecasts put net overseas migration at 295,000 in 2025–26, 245,000 in 2026–27 and 225,000 a year thereafter, roughly the level of the decade before the pandemic. The December 2026 update lowered the first figure to 290,000 and kept the other two. The count for 2025–26 came in at 286,410. Treasury's long-run assumption is about 235,000.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["IMMIGRATION"],
    context:
      "Forecasts of net migration have been wrong before, in both directions, which is the main reason sceptics do not take the glide path at face value. The statistics bureau's early indicator puts the year to September 2026 at [about 254,400](https://khanlist.com/story/should-have-started-tightening-much-earlier-migration-b13c944b), already close to the 2026–27 forecast.",
    disagreement:
      "Some say the forecast is too low, as earlier ones were. Others say the fall is already visible in the data.",
    evidence: [
      {
        type: "Official data",
        citation: "KPMG, Flash Alert 2026-124 — Australia 2026–27 federal budget migration measures and net overseas migration forecasts, 12 May 2026",
        url: "https://kpmg.com/xx/en/our-insights/gms-flash-alert/2026/flash-alert-2026-124.html",
      },
      {
        type: "Journalism",
        citation: "AAP, 'Migration plummets from post-pandemic record highs', 2026",
        url: "https://aapnews.aap.com.au/news/migration-plummets-from-post-pandemic-record-highs",
      },
      {
        type: "Official report",
        citation: "Australian Government, Mid-Year Economic and Fiscal Outlook 2026–27, December 2026 — net overseas migration forecasts",
        url: "https://budget.gov.au/content/myefo/download/myefo-2026-27.pdf",
      },
    ],
    votes: { n: 6, agree: 5, well: 5 },
  },
  {
    key: "M-grattan-rents",
    title: "Cutting net migration to 160,000 would lower rents by about 6 per cent over a decade",
    oneLiner: "The best-known estimate of how much migration moves rents: real, and modest.",
    body: "Grattan's analysis of the Coalition's 2025 pledge found that holding net overseas migration at 160,000 a year would leave rents about 6 per cent lower than otherwise after ten years, and that cutting permanent skilled visas alone would leave them about 2.5 per cent lower, at a significant cost to incomes. It also noted the federal government has little direct control over net migration, which is driven by uncapped temporary visas.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ["IMMIGRATION", ...HOUSING],
    context:
      "This figure is cited by both sides: supporters of a cap as proof the effect is real, opponents as proof it is small relative to supply measures.",
    disagreement: "Supporters of a cut say a 6 per cent fall matters to renters. Opponents say it is small after ten years, and point to the loss of income that Grattan also estimates.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, 'Cutting permanent migration may make housing cheaper, but it will definitely make us poorer'",
        url: "https://grattan.edu.au/news/cutting-permanent-migration-may-make-housing-cheaper-but-it-will-definitely-make-us-poorer/",
      },
    ],
    votes: { n: 5, agree: 4, well: 5 },
  },
  {
    key: "M-soft-caps",
    title: "The limit on new international students is a visa-processing target, not a law",
    oneLiner: "The 2026 level is 295,000. It works by slowing visas once a provider nears its share.",
    body: "After the Senate blocked legislated caps in November 2024, the government set 'national planning levels' for new international students and enforced them by slowing visa processing once a provider reaches 80 per cent of its allocation. The level rose from 270,000 in 2025 to 295,000 in 2026, with the Australian Tertiary Education Commission due to take over regulation of higher-education numbers from 2027.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["IMMIGRATION", "EDUCATION"],
    context:
      "How student numbers are actually controlled bears on whether a hard net-migration cap could be delivered at all, and on who would bear it.",
    disagreement: "Some say soft limits work well enough and can be adjusted quickly. Others say a limit without a law behind it will be missed.",
    evidence: [
      {
        type: "Journalism",
        citation: "The Conversation, Andrew Norton, 5 August 2025 — planning levels, enforceability and the 2027 commission",
        url: "https://theconversation.com/australias-student-caps-will-ease-up-in-2026-but-times-will-still-be-tough-for-international-education-262521",
      },
    ],
    votes: { n: 4, agree: 4, well: 4 },
  },

  // ---------------------------------------------------------------------------
  // Shared housing-supply claim (used in three debates)
  // ---------------------------------------------------------------------------
  {
    key: "H-supply-lagged",
    title: "New housing completions have not kept pace with population growth in Australia's largest cities over the past decade",
    oneLiner: "Dwellings built per new resident have fallen, and vacancy rates in Sydney, Melbourne, Brisbane and Perth sit near record lows.",
    body: "Completions peaked around 2017 and fell through the pandemic as costs rose and builders failed, while population growth resumed at pace. The national housing agency's projections show a cumulative shortfall against household formation through the second half of the decade.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    context:
      "This claim sits underneath several debates at once: migration, negative gearing, planning and parking all argue about the causes and cures of the same shortfall. It is written once here so each debate connects to the same evidence.",
    disagreement:
      "The shortfall is broadly accepted. What is contested is how much of it reflects demand growth and how much reflects construction capacity, planning constraints and financing, because each answer points to a different policy.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Building Approvals, Australia — dwelling units approved, monthly",
        url: "https://www.abs.gov.au/statistics/industry/building-and-construction/building-approvals-australia/latest-release",
      },
      {
        type: "Official report",
        citation: "Housing Australia (formerly NHFIC), State of the Nation's Housing — supply and demand projections",
        url: "https://www.housingaustralia.gov.au/",
      },
    ],
    votes: { n: 11, agree: 10, well: 8 },
  },

  // ---------------------------------------------------------------------------
  // Debate 5 — environmental approval deadlines
  // ---------------------------------------------------------------------------
  {
    key: "R-approvals",
    title: "The new environment law will speed up project approvals",
    oneLiner: "The last stage took effect on 1 December 2026. This asks about speed. Protection for nature is a separate debate.",
    body: "The Environment Protection Reform Act passed on 28 November 2025 after a Labor–Greens deal, creating a National Environmental Protection Agency, national environmental standards, a streamlined assessment pathway and a ministerial national-interest exemption. Fossil fuel projects are excluded from the fast track and the exemption. The EPA began on 1 July 2026; the final stage, including the faster assessment pathway, took effect on 1 December 2026.",
    type: "OPINION",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT", "ECONOMY"],
    stage: { stage: "DECIDED", note: "The faster path opened on 1 December 2026. Early decisions will show whether it is faster.", reviewOn: "2027-12-01" },
    context:
      "The [Environment Protection and Biodiversity Conservation Act](https://en.wikipedia.org/wiki/Environment_Protection_and_Biodiversity_Conservation_Act_1999) was reviewed twice since 2000 and both reviews, most recently the [2020 Samuel Review](https://epbcactreview.environment.gov.au/), found it slow and failing the environment. A first reform attempt stalled in 2024.\n\nThe second passed in November 2025 with Greens support, in exchange for excluding coal and gas from the streamlined pathway and the national-interest exemption, keeping the water trigger federal, and ending the native-forest logging exemption from July 2027 ([EDO summary](https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/)). A [Senate committee](https://corrs.com.au/insights/epbc-act-reforms-senate-committee-recommendations) reporting in 2026 backed the package but asked for published limits on the national-interest power. The [final stage](https://www.nortonrosefulbright.com/en-au/insights/publications/2026/12/epbc-act-reforms-the-final-tranche-of-the-reforms-is-now-in-force) took effect on 1 December 2026, with four national standards made and a First Nations engagement standard still being developed.\n\nNew South Wales is the first state to renew its agreement to assess projects for both governments. A [draft of a second agreement](https://www.claytonutz.com/insights/2026/december/one-approval-not-two-nsw-s-draft-approval-bilateral-for-solar-and-battery-projects) would let it also approve large solar and battery projects without a separate federal decision. Comments close on 11 January 2027.",
    disagreement: "The government and renewable developers say shorter time limits and clear standards will bring decisions sooner. Others say much of the delay happens before a project is formally lodged, where no time limit applies, and that the slowest lane now holds the gas projects other policies rely on.",
    evidence: [
      {
        type: "Official report",
        citation: "Department of Climate Change, Energy, the Environment and Water — Environment protection reforms: implementation timetable",
        url: "https://www.dcceew.gov.au/environment/epbc/epbc-act-reform",
      },
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 'Historic environment reforms: what happened in parliament and what comes next', 28 November 2025",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    timeline: [
      { label: "2000", text: "The EPBC Act takes effect, creating a federal approval layer for matters of national environmental significance." },
      { label: "2009", text: "The first statutory review finds the Act cumbersome and recommends reform. Little changes." },
      { label: "2020", text: "The Samuel Review finds the Act 'ineffective and inefficient', failing both industry and the environment." },
      { label: "28 Nov 2025", text: "The Environment Protection Reform Bills pass after a Labor–Greens deal excluding fossil fuels from fast-tracking and the national-interest exemption." },
      { label: "20 Feb 2026", text: "First provisions commence, including the national-interest exemption powers." },
      { label: "Apr 2026", text: "A Senate committee backs the package with 14 recommendations, chiefly for published limits on the national-interest power and clearer standards." },
      { label: "1 Jul 2026", text: "The National Environmental Protection Agency and Environment Information Australia are established." },
      { label: "1 Dec 2026", text: "The final stage takes effect, including the streamlined assessment pathway. Four national environmental standards are in place." },
      { label: "Mid 2027", text: "The government aims to start an agreement that lets New South Wales approve large solar and battery projects for both governments." },
    ],
    positions: [
      { group: "labor", stance: "SUPPORTS", summary: "Says a streamlined pathway will significantly cut the time for projects that give enough information up front.", asOf: "2025-11-27", source: "Labor", url: "https://alp.org.au/news/albanese-government-to-pass-historic-environmental-reforms" },
      { group: "coalition", stance: "CONTRADICTS", summary: "Before the final changes, one of its MPs told Parliament the bills would create more bureaucracy.", asOf: "2025-11-04", source: "Andrew Wallace MP, speech to Parliament", url: "https://andrewwallacemp.com.au/?p=10918" },
      { group: "oneNation", stance: "MIXED", summary: "Says it would fast-track renewables by letting projects skip full assessment.", source: "One Nation", url: "https://www.onenation.org.au/environment-protection-bill" },
    ],
    voices: [
      { title: "One approval, not two: NSW's draft approval bilateral for solar and battery projects", outlet: "Clayton Utz", author: "Claire Smith, Rebecca Hoare, Megan Duane, Lucy Shea and Ross McKinlay", url: "https://www.claytonutz.com/insights/2026/december/one-approval-not-two-nsw-s-draft-approval-bilateral-for-solar-and-battery-projects", kind: "explainer", stance: "SUPPORTS", publishedOn: "2026-12-21", newArgument: "One decision for both governments could save time that shorter deadlines cannot." },
      { title: "Historic environment reforms: what happened in parliament and what comes next", outlet: "Environmental Defenders Office", url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/", kind: "explainer", stance: "MIXED", publishedOn: "2025-11-28", votes: { n: 4, agree: 2, well: 4 } },
      { title: "EPBC Act reforms: Senate committee recommendations", outlet: "Corrs Chambers Westgarth", url: "https://corrs.com.au/insights/epbc-act-reforms-senate-committee-recommendations", kind: "explainer", stance: "MIXED", publishedOn: "2026-04-29" },
      { title: "Environment protection reforms", outlet: "Department of Climate Change, Energy, the Environment and Water", url: "https://www.dcceew.gov.au/environment/epbc/epbc-act-reform", kind: "report", stance: "SUPPORTS" },
      { title: "Wind and solar developers hope for faster decisions after 11th-hour nature deal between Labor and Greens", outlet: "RenewEconomy", author: "Rachel Williamson", url: "https://reneweconomy.com.au/wind-and-solar-developers-hope-for-faster-decisions-after-11th-hour-nature-deal-between-labor-and-greens/", kind: "report", stance: "SUPPORTS", publishedOn: "2025-11-27", votes: { n: 3, agree: 2, well: 2 } },
      { title: "Environmental law overhaul sparks political storm in Canberra", outlet: "SBS News", url: "https://www.sbs.com.au/news/podcast-episode/environmental-law-overhaul-sparks-political-storm-in-canberra/9up0q8zqm", kind: "interview", stance: "MIXED" },
      { title: "EPBC Act reforms passed", outlet: "Lander & Rogers", url: "https://www.landers.com.au/legal-insights-news/epbc-act-reforms-passed", kind: "explainer", stance: "MIXED" },
      { title: "Australian Parliament passes key reforms to Australia's national environmental laws", outlet: "White & Case", url: "https://www.whitecase.com/insight-alert/australian-parliament-passes-key-reforms-australias-national-environmental-laws", kind: "explainer", stance: "SUPPORTS" },
    ],
    votes: { n: 11, agree: 6, well: 7 },
  },
  {
    key: "A-samuel-slow",
    title: "The 2020 independent review of the EPBC Act found its approval processes slow, duplicative and unpredictable",
    oneLiner: "The government's own review reached the conclusion industry had been making for years.",
    body: "The review, led by Professor Graeme Samuel, found that assessment and approval under the Act duplicated state processes, took far longer than the statutory timeframes suggested, and gave proponents little certainty about what would be required of them.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT"],
    context:
      "The review was commissioned by a government sympathetic to industry and is nonetheless cited approvingly by environment groups, because it was equally damning about the Act's environmental record. It is the common reference point for everyone in the reform debate.",
    disagreement:
      "Industry reads the finding as a case for deadlines. Others note that the review recommended standards and an independent regulator instead.",
    evidence: [
      {
        type: "Official report",
        citation: "Independent Review of the EPBC Act, final report, 2020 — chapter on efficiency and duplication",
        url: "https://epbcactreview.environment.gov.au/",
      },
    ],
    votes: { n: 8, agree: 7, well: 7 },
  },
  {
    key: "A-delays-hit-renewables",
    title: "Approval delays fall on renewable energy and transmission projects as much as on mines and gas fields",
    oneLiner: "The energy transition now queues behind the same process the Act was designed to make mines pass through.",
    body: "Wind farms, solar farms and the transmission lines connecting them routinely trigger federal referral because of their footprint. Industry bodies report assessment times of two to four years, which they argue is incompatible with the build rate the market operator's plan requires.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", ...ENERGY],
    context:
      "This is what changed the politics of approval reform. When only extractive projects complained of delay, reform had one constituency; when the renewable build-out joined them, it had two.",
    disagreement:
      "Renewable developers' delay figures are accepted in broad terms. Environment groups argue that transmission and wind projects do have real impacts on threatened species and that fast-tracking them is not obviously better for the environment.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Clean Energy Council, submissions on environmental approval timeframes for renewable energy and transmission projects",
        url: "https://www.cleanenergycouncil.org.au/",
      },
    ],
    votes: { n: 6, agree: 5, well: 4 },
  },
  {
    key: "A-act-failed-species",
    title: "The same review found the Act has failed to halt the decline of Australia's threatened species",
    oneLiner: "The slow process is not buying environmental outcomes either.",
    body: "The Samuel Review found that the environment is in a state of decline under the Act, that the number of threatened species has grown, and that cumulative impacts are not assessed at all. Its reform package was designed to improve environmental results, not only speed.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT"],
    context:
      "Environment groups cite this finding to argue that reform which addresses only speed misreads the review. It is the mirror image of the efficiency finding and comes from the same document.",
    disagreement:
      "Not contested as a finding. The argument is whether speed and environmental outcomes are in tension, or whether a faster process with clearer standards could improve both.",
    evidence: [
      {
        type: "Official report",
        citation: "Independent Review of the EPBC Act, final report, 2020 — chapter on environmental outcomes",
        url: "https://epbcactreview.environment.gov.au/",
      },
    ],
    votes: { n: 7, agree: 6, well: 6 },
  },
  {
    key: "A-one-decision",
    title: "Letting a state decide for both governments would bring faster approvals",
    oneLiner: "A large project often needs a state approval and a federal one. The new law allows a single decision.",
    body: "The federal government can agree to accept a state's decision if the state applies the national environmental standards. A draft agreement with New South Wales would do this for large solar and battery projects. Developers would deal with one process instead of two.",
    type: "OPINION",
    evidenceStrength: "WEAK",
    tags: ["ENVIRONMENT", "GOVERNANCE"],
    context: "The draft was released on 26 November 2026 and is meant to start in the middle of 2027. The federal government could exclude a project, or suspend or end the agreement.",
    disagreement: "Supporters say two governments checking the same thing adds time and no protection. Critics of handing over approvals say a state can be too close to the projects it wants built.",
    evidence: [{ type: "Journalism", citation: "Clayton Utz, 21 December 2026 — terms and timetable of the draft agreement", url: "https://www.claytonutz.com/insights/2026/december/one-approval-not-two-nsw-s-draft-approval-bilateral-for-solar-and-battery-projects" }],
  },
  {
    key: "A-delay-pre-referral",
    title: "Much of the delay occurs before formal referral, in proponent studies a statutory clock would not cover",
    oneLiner: "The clock can only time the part of the process it can see.",
    body: "Proponents often spend years on baseline surveys, consultation and design changes before a project is formally referred. A statutory deadline starts at referral and would leave that period untouched, so headline approval times could fall without total project timelines changing much.",
    type: "FACT",
    evidenceStrength: "WEAK",
    tags: ["ENVIRONMENT"],
    context:
      "Timing data on the pre-referral phase is thin because it is not recorded anywhere official; the claim rests on proponents' own accounts and on inquiry evidence rather than a systematic dataset.",
    disagreement:
      "The claim is plausible and weakly evidenced. Supporters of deadlines answer that much pre-referral work is itself driven by uncertainty about what the regulator will require, which clearer standards and deadlines would reduce.",
    evidence: [
      {
        type: "Official report",
        citation: "Productivity Commission, Resources Sector Regulation, study report, 2020 — evidence on pre-referral timelines",
      },
    ],
  },
  {
    key: "A-minister-final",
    title: "The reforms leave the minister, not the national environmental standards, as the final decision-maker for high-impact projects",
    oneLiner: "Where the environment-law debate now sits: a standards-based system with a ministerial door around it.",
    body: "The reforms create national environmental standards and an agency to enforce them, but three design choices keep final discretion with the minister. A national-interest exemption, in force since February 2026, lets the minister exempt an action from the Act's protections. The agency has assessment and approval powers only when the minister delegates them, and can be directed when it does. And the published principles the Senate committee asked for, setting out when the exemption may be used, did not exist when the power commenced. Fossil fuel projects are barred from the exemption; everything else is not.",
    type: "OPINION",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT", "GOVERNANCE"],
    context:
      "This rolls up what were several separate objections into the one judgement they add up to. The facts beneath it, each argued on its own page, are the exemption power, the agency's structure, the missing guidance and the government's precedent argument. Whether discretion of this kind is a safeguard or a loophole is the question that divides the reform's supporters from its critics.",
    disagreement:
      "The government says the exemption is for genuine emergencies and defence, points to a 2023 carve-out for AUKUS nuclear waste as precedent, and says the agency is independent where it matters, in enforcement. Critics say a power defined by guidance not yet written is defined by whoever holds it next.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Corrs Chambers Westgarth, 'EPBC Act reforms: Senate committee recommendations', 29 April 2026",
        url: "https://corrs.com.au/insights/epbc-act-reforms-senate-committee-recommendations",
      },
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 'Historic environment reforms: what happened in parliament and what comes next', 28 November 2025",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 8, agree: 5, well: 7 },
  },
  {
    key: "A-exemption-power",
    title: "Since February 2026 the minister can exempt an action from the Act's protections on national-interest grounds, a power that began with no published principles for its use",
    oneLiner: "The exemption commenced before the guardrails the Senate committee asked for.",
    body: "Sections 157H to 157V, commenced on 20 February 2026, let the minister grant, vary or revoke national-interest exemptions from Part 3 of the Act. The Senate committee's main concern was that the power could approve high-impact projects inconsistent with the standards without a genuine national-interest basis; it recommended published principles, factors and thresholds, which had not been issued when the power began.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT", "GOVERNANCE"],
    context: "The order in which the power and its limits arrived is a large part of why trust in it is low.",
    disagreement: "The government said guidance would follow. Critics say it should have come first.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Corrs Chambers Westgarth, 29 April 2026 — commencement dates and committee recommendation on national-interest guidance",
        url: "https://corrs.com.au/insights/epbc-act-reforms-senate-committee-recommendations",
      },
    ],
    votes: { n: 5, agree: 5, well: 5 },
  },
  {
    key: "A-fossil-exclusion",
    title: "Coal, gas and petroleum projects should be excluded from the streamlined approval pathway and the national-interest exemption",
    oneLiner: "The Greens' condition for passing the reforms, now law: the projects with the largest impacts keep the full assessment.",
    body: "Under this proposal, adopted as part of the Labor–Greens deal on 28 November 2025, coal, gas and petroleum activities, including exploration, cannot use the streamlined assessment pathway, the national-interest exemption or bioregional planning approvals. The water trigger for large coal and unconventional gas projects stays with the Commonwealth rather than being devolved to states. The case for it is that these projects carry the largest and least reversible impacts, on land, water and climate, so speed should be denied to them first. The case against is that it puts gas supply projects, which the government's own energy plan and its reservation scheme rely on, into the slowest lane in the system.",
    type: "PROPOSAL",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT", ...ENERGY],
    context:
      "This began as a Greens demand and became the price of passage. It is written here as a proposal rather than as a bare fact because it is still argued: industry wants it narrowed to exclude gas, and environment groups want it extended to large-scale land clearing. Its status, enacted and in force, is part of the context, not the argument.",
    disagreement:
      "Supporters say the exclusion is the strongest sense in which the reforms do not trade protection for speed. Opponents in industry say it treats a gas peaker the same as a coal mine and will slow the firming capacity the transition needs. Some environment groups say it does not go far enough.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — terms of the Greens deal on fossil fuels and the water trigger",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
      {
        type: "Journalism",
        citation: "RenewEconomy, 'Wind and solar developers hope for faster decisions after 11th-hour nature deal between Labor and Greens'",
        url: "https://reneweconomy.com.au/wind-and-solar-developers-hope-for-faster-decisions-after-11th-hour-nature-deal-between-labor-and-greens/",
      },
    ],
    votes: { n: 7, agree: 4, well: 5 },
  },
  {
    key: "A-fossil-largest-impacts",
    title: "Coal and gas projects do the largest and least reversible damage the law assesses",
    oneLiner: "The reason the exclusion targets these projects first.",
    body: "Large coal mines and unconventional gas fields are the projects for which the Act's water trigger was created, and the only class of project whose scope 1 and 2 emissions must now be disclosed. Their footprints, groundwater effects and operating lives are the largest in the assessment system.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", ...ENERGY],
    context: "The factual basis for treating fossil fuel projects as a class rather than case by case.",
    disagreement: "Industry says impact depends on the project, not the fuel, and that a gas peaker on an industrial site is not a coal mine.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — water trigger and emissions disclosure provisions",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "A-gas-slow-lane",
    title: "Keeping gas supply projects in the slowest approval lane conflicts with the government's reliance on new gas for firming and for the reservation scheme",
    oneLiner: "The industry's objection to the exclusion, and the point where the energy and environment debates meet.",
    body: "The market operator's plan keeps gas-fired generation as firming through the 2030s, and the east-coast reservation scheme depends on new supply coming on. Excluding gas projects from streamlined assessment means the supply the government is counting on faces the longest process in the system.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", ...ENERGY],
    context: "Both halves of this claim are government policy; the tension between them is the argument.",
    disagreement: "Environment groups answer that the streamlined pathway was never meant for the highest-impact projects and that gas supply shortfalls are a reason to build storage faster, not to assess gas fields less.",
    evidence: [
      {
        type: "Official report",
        citation: "Australian Energy Market Operator, Integrated System Plan — role of gas-powered generation",
        url: "https://aemo.com.au/energy-systems/major-publications/integrated-system-plan-isp",
      },
    ],
    votes: { n: 5, agree: 3, well: 4 },
  },
  {
    key: "A-effects",
    title: "The streamlined pathway, bioregional plans and the national-interest exemption could let large-scale land clearing, critical-minerals mines and badly sited renewable projects through with less scrutiny than before",
    oneLiner: "What kinds of projects the new system could pass: the question most readers actually want answered.",
    body: "The reforms create three faster routes: a streamlined assessment for projects that meet the standards, bioregional plans under which actions consistent with the plan need no project-level federal assessment, and the national-interest exemption. Fossil fuel projects are barred from all three. The Environmental Defenders Office warns the remaining routes lack guardrails for large-scale vegetation clearing, critical-mineral mining and renewable energy in unsuitable locations. The claims beneath this one take each project type in turn.",
    type: "OPINION",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT"],
    context:
      "This claim exists to make the law's effects explorable by project type rather than by legal mechanism. Each child is one kind of project and what the new routes mean for it; the counter-claim is that the standards, which did not exist before, bind every route except the exemption.",
    disagreement:
      "The government and renewable developers say the standards are the protection and the fast routes merely remove duplication. Environment groups say the standards are still in draft, the bar for refusal was raised, and plans can approve in bulk what no one would approve in detail.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — national interest pathways and what they could fast-track",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 6, agree: 4, well: 4 },
  },
  {
    key: "A-effect-clearing",
    title: "Under a bioregional plan, land clearing consistent with the plan could proceed without project-level federal assessment",
    oneLiner: "Bulk approval by plan is the route environment groups fear most for agriculture and development clearing.",
    body: "Bioregional planning lets the Commonwealth and a state agree in advance which classes of action in a region are acceptable. Once a plan is made, actions consistent with it do not need their own federal referral. Large-scale vegetation clearing is the activity the Environmental Defenders Office names first as needing limits set through regulation and the standards.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", "AGRICULTURE"],
    context: "Clearing is the largest single driver of habitat loss the old Act failed to control; whether plans control it better or worse is open.",
    disagreement: "Supporters of planning say regional assessment is more rigorous than project-by-project review and catches cumulative impacts the old Act ignored.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — bioregional planning pathway and vegetation clearing",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "A-effect-critical-minerals",
    title: "Critical-minerals mines are eligible for the streamlined pathway and the national-interest exemption, unlike coal and gas",
    oneLiner: "The mining the government most wants to speed up is also the mining the fast routes are open to.",
    body: "The fossil fuel exclusion does not reach lithium, rare earths, copper or other critical-minerals projects. They can use streamlined assessment where they meet the standards and are within scope of the national-interest exemption, which the Environmental Defenders Office lists among the activities the exemption could fast-track.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", "ECONOMY"],
    context: "Critical minerals sit at the intersection of the government's industrial strategy and the environment reforms; this is where the national-interest power is most likely to be tested first.",
    disagreement: "Supporters say critical minerals are the transition's supply chain and deserve priority; critics say a mine's impact on a threatened species does not depend on what it digs up.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — activities within reach of the national-interest pathways",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "A-effect-renewables",
    title: "Wind, solar and transmission projects get the streamlined pathway, including where they affect threatened species habitat",
    oneLiner: "The intended beneficiaries of faster decisions, and the test of whether speed and protection can coexist.",
    body: "Renewable developers welcomed the reforms as the end of two-to-four-year assessments. Transmission corridors and large wind farms routinely intersect threatened species habitat, and the Environmental Defenders Office names renewables in unsuitable locations among the projects the fast routes could pass with less scrutiny.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", ...ENERGY],
    context: "This is the case that splits the environment movement: the projects that decarbonise the grid are also projects with footprints.",
    disagreement: "Developers say siting standards and offsets handle this; some conservation groups want transmission excluded from streamlining in the same way as fossil fuels.",
    evidence: [
      {
        type: "Journalism",
        citation: "RenewEconomy, 'Wind and solar developers hope for faster decisions after 11th-hour nature deal between Labor and Greens'",
        url: "https://reneweconomy.com.au/wind-and-solar-developers-hope-for-faster-decisions-after-11th-hour-nature-deal-between-labor-and-greens/",
      },
    ],
    votes: { n: 5, agree: 4, well: 4 },
  },
  {
    key: "A-standards-bind",
    title: "Projects on the streamlined pathway must still meet national environmental standards, which did not exist under the old Act",
    oneLiner: "The counter to the effects claim: the fast route has a floor the slow one never had.",
    body: "The old Act had no binding standards; decisions rested on ministerial judgement against broad objects. The reforms create National Environmental Standards, with the first four commencing from August 2026, and a project can use the streamlined pathway only where it is consistent with them. The national-interest exemption is the one route that can bypass them.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT"],
    context: "Whether the standards are strong enough is argued separately; that they exist and bind the streamlined route is not.",
    disagreement: "Critics note the standards were still in draft when the pathway was legislated and that the Senate committee asked for revised drafts and clearer benchmarks.",
    evidence: [
      {
        type: "Official report",
        citation: "Department of Climate Change, Energy, the Environment and Water — Environment protection reforms: standards and implementation timetable",
        url: "https://www.dcceew.gov.au/environment/epbc/epbc-act-reform",
      },
      {
        type: "Think tank / NGO",
        citation: "Corrs Chambers Westgarth, 29 April 2026 — committee recommendations on the standards",
        url: "https://corrs.com.au/insights/epbc-act-reforms-senate-committee-recommendations",
      },
    ],
    votes: { n: 5, agree: 4, well: 5 },
  },
  {
    key: "A-aukus-precedent",
    title: "The government points to a 2023 carve-out of AUKUS nuclear-waste facilities from environment law as precedent for a national-interest exemption",
    oneLiner: "The exemption is not new in kind, the government argues, only in form.",
    body: "Responding to concern about the exemption, the minister cited the 2023 legislation that exempted AUKUS submarine nuclear-waste management from parts of the environmental approval regime, passed with bipartisan support, as the kind of case the new power is for.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", "DEFENCE"],
    context: "Precedent arguments cut both ways here: the AUKUS exemption was itself contested by environment groups.",
    disagreement: "The government says the power is meant for cases like this. Critics answer that a one-off Act debated in Parliament is a different thing from a standing ministerial power.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — government response citing the 2023 AUKUS carve-out",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 3, agree: 2, well: 2 },
  },
  {
    key: "A-epa-independence",
    title: "The minister can direct the new environment agency when it approves projects",
    oneLiner: "An EPA was the reform's centrepiece; how independent it is remains contested.",
    body: "The agency gets assessment and approval powers only when the minister delegates them, and when acting under delegation it can be directed. Under its own enforcement powers it is free of direction but must answer a ministerial statement of expectations. Its chief executive is appointed by the Governor-General on the minister's advice; there is no board.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: ["ENVIRONMENT", "GOVERNANCE"],
    context: "Environment groups campaigned for an independent regulator for a decade; what they got is a regulator independent in enforcement and answerable in approvals.",
    disagreement: "Critics say an agency that can be directed is not independent. Supporters say elected ministers should answer for approvals, and that the agency is free of direction when it enforces the law.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — structure and direction powers of the National EPA",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 5, agree: 4, well: 5 },
  },
  {
    key: "A-unacceptable-bar",
    title: "The reforms raised the bar for refusing a project on 'unacceptable impacts' from impacts that are likely to impacts that are certain",
    oneLiner: "A drafting change environment groups regard as a weakening.",
    body: "The final bills removed 'likely to have' from the unacceptable-impacts test, so that a refusal on that ground now requires the impact to be certain rather than probable. The Environmental Defenders Office lists it among the package's remaining shortcomings, alongside time-limited stop-work orders and the retained restoration fund.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT"],
    context: "Small words in environmental law carry large consequences; this one determines how much uncertainty a proponent gets the benefit of.",
    disagreement: "The change is agreed. Whether it matters in practice depends on how the standards define impacts, which is still being settled.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Environmental Defenders Office, 28 November 2025 — 'what remains wrong'",
        url: "https://www.edo.org.au/2025/11/28/historic-environment-reforms-what-happened-in-parliament-and-what-comes-next/",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },
  {
    key: "A-timeframes-cut",
    title: "The streamlined pathway shortens the statutory assessment-and-approval period from 70 days to 50 or fewer",
    oneLiner: "The speed gain, as quantified in the bills as introduced.",
    body: "Law-firm analysis of the bills as introduced put the new streamlined pathway's statutory period at 50 days or less against the current 70, alongside removal of duplication with state processes. The provisions took effect on 1 December 2026, so the figure is a design claim rather than an observed result.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["ENVIRONMENT", "ECONOMY"],
    context: "Statutory clocks measure only the part of the process they cover, which is why the pre-referral claim below still matters.",
    disagreement: "Supporters expect decisions to come sooner. Critics expect the clock to be stopped often, as it was under the old Act.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Lander & Rogers, 'EPBC Act reforms passed' — streamlined pathway timeframes",
        url: "https://www.landers.com.au/legal-insights-news/epbc-act-reforms-passed",
      },
    ],
    votes: { n: 4, agree: 3, well: 3 },
  },

  // ---------------------------------------------------------------------------
  // Debate 6 — parking minimums
  // ---------------------------------------------------------------------------
  {
    key: "R-parking",
    title: "Councils should abolish minimum parking requirements for new housing",
    oneLiner: "Whether planning schemes should stop requiring a set number of car spaces per new dwelling and let builders decide.",
    body: "Most Australian planning schemes require new apartments and townhouses to include a minimum number of off-street car spaces, typically one or more per dwelling. The proposal removes the minimum. Developers could still build parking; they would no longer be required to.",
    type: "PROPOSAL",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TRANSPORT", "LOCAL"],
    stage: { stage: "OPEN", note: "Rules differ by state and council. Victoria has already removed minimums near frequent public transport.", reviewOn: "2027-06-30" },
    context:
      "Parking minimums date from the mid-twentieth century and were set to keep new buildings from pushing cars onto the street ([Wikipedia: parking mandates](https://en.wikipedia.org/wiki/Parking_mandates)). They are now identified as a large hidden cost of housing: Grattan's May 2026 report [Wasted space](https://grattan.edu.au/report/wasted-space/) estimates they add roughly $70,000 to a two-bedroom apartment in Sydney, $62,000 in Melbourne and up to $137,000 in Perth, and that Australia builds more than a billion dollars of unused off-street parking a year.\n\nSome Australian governments have moved. [Victoria removed minimums](https://www.premier.vic.gov.au/yes-more-homes-and-yes-more-local-infrastructure) near high-frequency public transport in December 2025, and New South Wales' low- and mid-rise housing rules limit councils' ability to refuse projects on parking grounds. Grattan wants states to override council minimums everywhere.",
    disagreement:
      "Supporters of removal say buyers should not have to pay for spaces they may not use. Opponents worry that residents will own cars anyway and park on the street. The question is who should bear the cost: the resident who parks on the street, the neighbour who loses a space, or the buyer who pays for a car space they do not use. Grattan's finding that up to 40 per cent of inner-Melbourne street spaces sit empty at night is recent evidence for removal. We have not yet found a detailed public case from councils or residents for keeping minimums.",
    evidence: [
      {
        type: "Academic research",
        citation: "Donald Shoup, The High Cost of Free Parking (updated edition, 2011)",
      },
    ],
    timeline: [
      { label: "1950s–70s", text: "Australian councils adopt parking minimums as cars become universal." },
      { label: "2005", text: "Shoup's work popularises the argument that minimums are an unpriced subsidy to driving." },
      { label: "2016", text: "Auckland removes minimums citywide; several US cities follow over the next decade." },
      { label: "Dec 2025", text: "Victoria removes parking minimums for new homes near high-frequency public transport, citing 40 per cent empty residential car parks in inner Melbourne." },
      { label: "May 2026", text: "Grattan Institute's 'Wasted space' calls on states to override council minimums nationally: 86,000 unneeded spaces and $5.2 billion over five years." },
    ],
    voices: [
      { title: "Wasted space: Axe car-parking rules to ease the housing crisis", outlet: "Grattan Institute", author: "Aruna Sathanapally, Ashleigh Chang, Dominic Behrens and Matthew Bowes", url: "https://grattan.edu.au/report/wasted-space/", kind: "report", stance: "SUPPORTS", votes: { n: 5, agree: 4, well: 5 } },
      { title: "Axe car-parking rules to cut the cost of housing", outlet: "Grattan Institute", author: "Georgia Folker", url: "https://grattan.edu.au/axe-car-parking-rules-to-cut-the-cost-of-housing/", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2026-05-19" },
      { title: "Yes to more homes and yes to more local infrastructure", outlet: "Premier of Victoria (former Labor government)", url: "https://www.premier.vic.gov.au/yes-more-homes-and-yes-more-local-infrastructure", kind: "party", by: "vicLabor", stance: "SUPPORTS", publishedOn: "2025-12-02", votes: { n: 2, agree: 1, well: 1 } },
      { title: "Car parking rules for apartments are wasting space and billions of dollars", outlet: "WhichCar", url: "https://www.whichcar.com.au/news/car-parking-rules-apartments-wasting-space-money-grattan-institute", kind: "report", stance: "MIXED", publishedOn: "2026-05-20" },
      { title: "Australia's $1 billion car park problem has an answer", outlet: "Drive", author: "Ethan Cardinal", url: "https://www.drive.com.au/caradvice/australias-1-billion-car-park-problem-has-an-answer/", kind: "op-ed", stance: "SUPPORTS", publishedOn: "2026-05-27" },
      { title: "Unlocking Victorian development with modernised car parking requirements", outlet: "Urbis", url: "https://urbis.com.au/perspectives/unlocking-victorian-development-with-modernised-car-parking-requirements", kind: "explainer", stance: "SUPPORTS" },
      { title: "How parking rules add $137,000 to a new home", outlet: "Australian Broker", author: "Mina Martin", url: "https://www.brokernews.com.au/news/breaking-news/how-parking-rules-add-137000-to-a-new-home-289380.aspx", kind: "report", stance: "SUPPORTS", publishedOn: "2026-05-20" },
    ],
    votes: { n: 12, agree: 6, well: 7 },
  },
  {
    key: "P-cost-per-space",
    title: "Parking minimums add roughly $70,000 to the cost of a two-bedroom apartment in Sydney, $62,000 in Melbourne and up to $137,000 in Perth",
    oneLiner: "Grattan's 2026 estimates of what the rules add to each new apartment.",
    body: "Basement and podium parking is among the most expensive floor space in a building, and the requirement often forces an extra basement level. Grattan's May 2026 report put the cost of mandated parking at about $70,000 per two-bedroom apartment in Sydney, $62,000 in Melbourne, $113,000 in Brisbane, $95,000 in Adelaide and $137,000 in Perth, recovered in the price of every apartment including those bought by people without cars.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: HOUSING,
    context:
      "The cost claim is the economic core of the case against minimums. The 2026 figures gave it numbers that governments now quote: Victoria cited Grattan's $70,000 when it changed its rules.",
    disagreement:
      "The magnitude is broadly agreed. Whether removing the requirement lowers prices or raises developer margins is the live question, and depends on local competition.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Wasted space: Axe car-parking rules to ease the housing crisis, May 2026",
        url: "https://grattan.edu.au/report/wasted-space/",
      },
      {
        type: "Academic research",
        citation: "Donald Shoup, The High Cost of Free Parking — construction cost of structured parking",
      },
    ],
    votes: { n: 8, agree: 7, well: 7 },
  },
  {
    key: "P-auckland",
    title: "New Auckland homes near frequent transport have fewer car spaces since minimums ended",
    oneLiner: "The closest large-scale natural experiment in a comparable city.",
    body: "The Auckland Unitary Plan, operative from late 2016, removed minimum parking requirements across the city. Subsequent research found that developments near frequent public transport built substantially fewer spaces per dwelling, while those in car-dependent areas continued to provide roughly what they had before.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TRANSPORT"],
    place: "WORLD",
    context:
      "Auckland is the reference case for Australian councils because its housing market, car ownership and urban form are similar. It is also the case opponents study for evidence of street-parking spillover.",
    disagreement: "People disagree about what followed: whether homes became cheaper, and whether street parking became harder to find.",
    evidence: [
      {
        type: "Primary source",
        citation: "Auckland Council, Auckland Unitary Plan (Operative in part, 2016) — removal of minimum parking requirements",
        url: "https://www.aucklandcouncil.govt.nz/",
      },
    ],
    votes: { n: 6, agree: 5, well: 5 },
  },
  {
    key: "P-spillover",
    title: "Without minimums, residents' cars spill onto surrounding streets and crowd out existing residents",
    oneLiner: "If the building does not house the cars, the street does.",
    body: "Residents of new developments will own cars at roughly the rate of their neighbours, whatever the building provides. Opponents of removal argue the predictable result is competition for kerbside space that existing residents regard as theirs.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: [...HOUSING, "TRANSPORT"],
    context:
      "This is the objection that fills council meetings. It is a real cost; the question is whether it is the council's problem to solve through the building or through the street.",
    disagreement:
      "Supporters of removal generally concede spillover occurs where street parking is free and unmanaged, and argue the remedy is to manage the street. Opponents regard that as shifting a cost onto existing residents who did not choose it.",
    evidence: [],
    votes: { n: 8, agree: 5, well: 4 },
  },
  {
    key: "P-manage-street",
    title: "Councils can manage street parking with permits and pricing, independently of what new buildings provide",
    oneLiner: "Kerbside space is the council's to allocate; it does not have to be first-come, first-served.",
    body: "Resident permit schemes, time limits and paid parking are standard tools and are already used in most inner suburbs. They address street crowding directly, whatever the parking provision in new buildings, and can be introduced in the same decision that removes the minimum.",
    type: "PROPOSAL",
    evidenceStrength: "NONE",
    tags: ["TRANSPORT", "LOCAL"],
    context:
      "This is the standard answer to the spillover objection and is the usual companion measure where minimums have been removed.",
    disagreement:
      "The tools exist and work. The disagreement is political: residents who currently park free on the street are being asked to accept permits or charges so that new residents can pay less for housing.",
    evidence: [],
    votes: { n: 6, agree: 4, well: 5 },
  },
  {
    key: "P-suburbs-lack-transit",
    title: "Most Australian suburbs lack public transport frequent enough to make living without a car practical",
    oneLiner: "Outside the inner ring, a car is not a choice.",
    body: "Census journey-to-work data shows car use above 70 per cent in most middle and outer suburbs, and service frequency outside peak hours is low. In those areas the assumption behind removing minimums, that some residents will choose not to own a car, does not hold for most households.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: ["TRANSPORT"],
    context:
      "This claim limits the geography of the proposal rather than opposing it outright: it suggests removal makes sense near frequent transit and little sense elsewhere, which is roughly what Auckland's experience showed.",
    disagreement:
      "Some say it is a reason to keep minimums in those suburbs. Others say developers there will build parking anyway, because buyers want it.",
    evidence: [
      {
        type: "Official data",
        citation: "Australian Bureau of Statistics, Census of Population and Housing — method of travel to work by statistical area",
        url: "https://www.abs.gov.au/census",
      },
    ],
    votes: { n: 6, agree: 5, well: 5 },
  },
  {
    key: "P-market-provides",
    title: "Developers still build parking where buyers want it",
    oneLiner: "A minimum changes nothing where people want cars, and forces waste where they do not.",
    body: "In car-dependent suburbs, apartments without parking do not sell, so developers build it whether or not it is required. The minimum only has an effect where buyers would accept less parking than the rule demands, which is exactly where it is most costly and least useful.",
    type: "OPINION",
    evidenceStrength: "NONE",
    tags: [...HOUSING, "TRANSPORT"],
    context:
      "This is the market-logic version of the case for removal and the reason the Auckland result is not surprising to its supporters: provision fell where demand was lower and held where it was not.",
    disagreement:
      "Opponents argue developers under-provide because the spillover cost falls on neighbours, not on the building, so the market signal is incomplete. Whether that externality is large is the dispute.",
    evidence: [],
  },
  {
    key: "P-street-vacant",
    title: "Many car spaces in inner Melbourne sit empty at night",
    oneLiner: "Government and Grattan figures put it at up to 40 per cent.",
    body: "Victoria's government cited up to 40 per cent of inner-Melbourne residential car parks sitting empty when it changed its rules, and Grattan's report found a similar share of on-street spaces vacant overnight, with most of the occupied ones used by residents who also have a garage or driveway. If the street is that underused, new residents' cars have somewhere to go.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TRANSPORT"],
    place: "VICTORIA",
    context:
      "This is the first systematic Australian evidence on the question the spillover objection turns on. It covers inner Melbourne; whether it generalises to middle suburbs is open.",
    disagreement:
      "Opponents say averages hide the streets that are full, and that it is those streets' residents who object. Supporters say that is an argument for permits on those streets, not for mandating basements everywhere.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Wasted space, May 2026 — on-street occupancy findings",
        url: "https://grattan.edu.au/report/wasted-space/",
      },
      {
        type: "Primary source",
        citation: "Premier of Victoria, 'Yes to more homes and yes to more local infrastructure', 2 December 2025",
        url: "https://www.premier.vic.gov.au/yes-more-homes-and-yes-more-local-infrastructure",
      },
    ],
    votes: { n: 5, agree: 4, well: 4 },
  },
  {
    key: "P-built-to-minimum",
    title: "Seventy-three per cent of Melbourne apartments built since 2019 provided exactly the legal minimum number of car spaces",
    oneLiner: "If most buildings sit at the floor, the floor is binding.",
    body: "Grattan found that since 2019, 73 per cent of Melbourne apartments and 70 per cent of townhouses were built with precisely the minimum parking the rules required. A rule that most projects would exceed anyway would not show this pattern; one that most projects would undercut if allowed does.",
    type: "FACT",
    evidenceStrength: "MODERATE",
    tags: HOUSING,
    place: "VICTORIA",
    context:
      "This answers the claim that minimums rarely bind because developers build parking anyway: in Melbourne they build to the line and no further.",
    disagreement:
      "Developers say building to the minimum reflects the rule setting market expectations, not suppressed demand for less; Grattan reads it the other way.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Wasted space, May 2026 — share of dwellings built at the minimum",
        url: "https://grattan.edu.au/report/wasted-space/",
      },
    ],
    votes: { n: 4, agree: 3, well: 4 },
  },
  {
    key: "P-victoria-removed",
    title: "Victoria removed minimum parking requirements for new homes near high-frequency public transport in December 2025",
    oneLiner: "The first Australian state to act, on an accessibility basis.",
    body: "From December 2025 Victorian planning rules vary parking requirements by public-transport accessibility level, with no minimums in areas of high or medium accessibility. Accessible parking for people with disabilities is unchanged and developers may still build more spaces with a permit.",
    type: "FACT",
    evidenceStrength: "STRONG",
    tags: [...HOUSING, "TRANSPORT"],
    place: "VICTORIA",
    context:
      "A live Australian trial of the proposal, roughly a year old. Its results, on provision, prices and street parking, are what the next round of this debate will be about.",
    disagreement:
      "Opponents note that it is limited to areas with good transport. Grattan argues that this limit should go next.",
    evidence: [
      {
        type: "Primary source",
        citation: "Premier of Victoria, 'Yes to more homes and yes to more local infrastructure', 2 December 2025",
        url: "https://www.premier.vic.gov.au/yes-more-homes-and-yes-more-local-infrastructure",
      },
      {
        type: "Journalism",
        citation: "Urbis, 'Unlocking Victorian development with modernised car parking requirements'",
        url: "https://urbis.com.au/perspectives/unlocking-victorian-development-with-modernised-car-parking-requirements",
      },
    ],
    votes: { n: 5, agree: 5, well: 4 },
  },
  {
    key: "P-unbundle",
    title: "Car spaces could be sold separately from apartments so that only buyers who want parking pay for it",
    oneLiner: "Grattan's companion proposal: unbundle the space from the home.",
    body: "Alongside removing minimums, Grattan recommends removing parking maximums and allowing car spaces to be titled and sold separately from dwellings, so a household without a car is not obliged to buy one and a household with two can buy two.",
    type: "PROPOSAL",
    evidenceStrength: "MODERATE",
    tags: [...HOUSING, "TRANSPORT"],
    context: "Unbundling turns parking from a planning quantity into a priced good, which is the logic of the whole proposal carried to the sale contract.",
    disagreement: "Strata and lending rules complicate separate titling; opponents also note it does nothing for street parking.",
    evidence: [
      {
        type: "Think tank / NGO",
        citation: "Grattan Institute, Wasted space, May 2026 — recommendations",
        url: "https://grattan.edu.au/report/wasted-space/",
      },
    ],
    votes: { n: 3, agree: 2, well: 3 },
  },
];

// =============================================================================
// CONNECTIONS
// `from` is the child (the argument), `to` is the parent it bears on.
// =============================================================================

const originalConnections: ConnDef[] = [
  // --- nuclear ---------------------------------------------------------------
  { from: "E-gencost", to: "R-nuclear", relation: "CONTRADICTS", strength: "DECISIVE", reason: "If nuclear is the most expensive option, the main argument for lifting the ban loses its footing.", votes: [7, 3, 2] },
  { from: "E-not-in-time", to: "R-nuclear", relation: "CONTRADICTS", strength: "DECISIVE", contentiousAsOf: "2026-11-14", reason: "The case for repeal is made in terms of this decade's problems; if nuclear cannot touch them, the case has to be remade on other grounds.", votes: [6, 3, 1] },
  { from: "E-distraction", to: "R-nuclear", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Counts against pursuing repeal now even for those who accept it in principle.", votes: [1, 4, 2] },
  { from: "E-smr-ban", to: "R-nuclear", relation: "SUPPORTS", strength: "RELEVANT", reason: "A positive reason for repeal that does not depend on building a large plant soon.", votes: [2, 4, 1] },
  { from: "E-data-centres", to: "R-nuclear", relation: "SUPPORTS", strength: "RELEVANT", reason: "Supplies a private customer and removes the public-cost objection, without touching the timing objection.", votes: [2, 3, 2] },
  { from: "E-state-bans", to: "R-nuclear", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Shows how little federal repeal changes on its own; it does not argue the ban is right.", votes: [0, 2, 4] },
  { from: "E-smr-data-centre-cost", to: "E-data-centres", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If the data-centre customer would pay billions more for nuclear than for solar, the customer is unlikely to appear.", votes: [2, 3, 0] },
  { from: "E-ban-separate", to: "R-nuclear", relation: "SUPPORTS", strength: "RELEVANT", reason: "Separates repeal from construction, which blunts most cost and timing objections without settling them.", votes: [2, 4, 2] },
  { from: "E-france-ontario", to: "R-nuclear", relation: "SUPPORTS", strength: "RELEVANT", reason: "Shows the technology can run a low-emissions grid; it does not show it can be built here in time or at a competitive cost.", votes: [2, 5, 2] },
  { from: "E-unsafe", to: "R-nuclear", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Safety is a reason to regulate reactors, which repeal would permit; it does not by itself argue for a legislative ban.", votes: [1, 2, 5] },

  // --- the contentious nuclear claim has its own arguments --------------------------------
  { from: "E-not-before-2040", to: "E-not-in-time", relation: "SUPPORTS", strength: "DECISIVE", reason: "The timing claim rests on this estimate.", votes: [5, 2, 0] },
  { from: "E-coal-closures", to: "E-not-in-time", relation: "SUPPORTS", strength: "RELEVANT", reason: "Sets the deadline nuclear would miss.", votes: [2, 4, 1] },
  { from: "E-gas-firming", to: "E-not-in-time", relation: "SUPPORTS", strength: "RELEVANT", reason: "Shows the firming problem is being solved by other means in the meantime.", votes: [1, 3, 2] },
  { from: "E-smr-none-built", to: "E-smr-ban", relation: "CONTRADICTS", strength: "RELEVANT", reason: "The option being kept open has not yet been shown to exist commercially.", votes: [2, 3, 0] },
  { from: "E-no-regulator", to: "E-not-before-2040", relation: "SUPPORTS", strength: "RELEVANT", reason: "Each missing institution adds years to the sequence before construction can start.", votes: [2, 4, 1] },
  { from: "E-uae-twelve-years", to: "E-not-before-2040", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Shows a newcomer can build in about twelve years; from 2026 that lands in the late 2030s, so it narrows the claim without defeating it.", votes: [2, 4, 2] },
  { from: "A-samuel-slow", to: "E-not-before-2040", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "A reactor would pass through the same slow approval process as every other major project, adding to the timeline.", votes: [0, 2, 3] },

  // --- gas reservation -------------------------------------------------------
  { from: "E-grandfathered-contracts", to: "R-gas", relation: "CONTRADICTS", strength: "DECISIVE", contentiousAsOf: "2026-11-14", reason: "If the exemptions leave too little gas in the scheme, it cannot move the price whatever its headline share.", votes: [5, 2, 0] },
  { from: "E-wa-domgas", to: "R-gas", relation: "SUPPORTS", strength: "RELEVANT", reason: "The precedent the scheme is modelled on coincides with the outcome it promises.", votes: [3, 4, 1] },
  { from: "E-east-prices", to: "R-gas", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "Establishes the problem the scheme answers; says nothing about whether this design solves it.", votes: [1, 2, 4] },
  { from: "E-investment-deterrent", to: "R-gas", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If new supply dries up, prices rise regardless of how the existing gas is allocated.", votes: [2, 4, 1] },
  { from: "E-market-working", to: "R-gas", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Questions whether lower gas prices are the right goal at all during a transition away from gas.", votes: [1, 2, 4] },
  { from: "E-adgsm", to: "R-gas", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "A supply lever already existed and was never triggered; reservation must show what it adds.", votes: [0, 2, 3] },
  { from: "E-gas-firming", to: "R-gas", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "Gas demand for firming persists, so the domestic price keeps mattering.", votes: [0, 2, 3] },
  { from: "E-coal-closures", to: "R-gas", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "Coal's exit raises reliance on gas in exactly the years the scheme starts.", votes: [0, 2, 3] },
  { from: "E-gencost", to: "R-gas", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Cheaper renewables erode long-run gas demand, which weakens the case slowly.", votes: [0, 1, 4] },

  // --- the contentious gas claim has its own arguments -----------------------------------
  { from: "E-export-tax-instead", to: "R-gas", relation: "CONTRADICTS", strength: "RELEVANT", reason: "A competing instrument for the same goal; counts against reservation as the choice, not against lower prices.", votes: [1, 3, 2] },
  { from: "E-export-tax-lowers-prices", to: "E-export-tax-instead", relation: "SUPPORTS", strength: "DECISIVE", reason: "The proposal is about prices; if a tax would not lower them, it fails on its own terms.", votes: [3, 1, 0] },
  { from: "E-export-tax-revenue", to: "E-export-tax-instead", relation: "SUPPORTS", strength: "RELEVANT", reason: "Adds a benefit reservation cannot offer, without settling the price question.", votes: [1, 3, 0] },
  { from: "E-softened-110", to: "E-grandfathered-contracts", relation: "SUPPORTS", strength: "RELEVANT", reason: "A reserve pegged to demand that two producers already meet reserves little new gas.", votes: [2, 3, 0] },
  { from: "E-southern-price-modelling", to: "E-grandfathered-contracts", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Even modest extra southern supply lowers prices in the modelling the government relies on.", votes: [1, 3, 1] },
  { from: "E-wa-cheap-gas", to: "E-wa-domgas", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If geology explains the precedent, the precedent proves less than it seems.", votes: [1, 3, 1] },
  { from: "E-industry-split", to: "E-investment-deterrent", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Producers who already supply the domestic market accepted the rule without threatening investment.", votes: [1, 3, 1] },


  // --- negative gearing ------------------------------------------------------
  { from: "H-investor-loans-established", to: "R-negative-gearing", relation: "SUPPORTS", strength: "DECISIVE", reason: "The proposal's core premise is that the concession is not producing new supply; this is the evidence for it.", votes: [5, 3, 1] },
  { from: "H-ng-materially-affordable", to: "R-negative-gearing", relation: "SUPPORTS", strength: "RELEVANT", reason: "The outcome most proponents want from the proposal; it is argued separately because it may be false while the proposal is still justified.", votes: [3, 4, 2] },
  { from: "H-second-home-value", to: "R-negative-gearing", relation: "SUPPORTS", strength: "RELEVANT", reason: "A fairness ground that survives even if the price effect is negligible.", votes: [2, 4, 2] },
  { from: "H-rents-rise", to: "R-negative-gearing", relation: "CONTRADICTS", strength: "DECISIVE", contentiousAsOf: "2026-12-29", reason: "If true, the proposal harms the renters it is meant to help, which would defeat it.", votes: [4, 3, 2] },
  { from: "H-supply-lagged", to: "R-negative-gearing", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If supply is the dominant driver, the concession is a second-order factor and the proposal aims at the wrong target.", votes: [4, 3, 2] },
  { from: "H-middle-income", to: "R-negative-gearing", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Who benefits bears on fairness, not on whether the concession adds supply or raises prices.", votes: [1, 3, 4] },
  { from: "H-foreign-buyers", to: "R-negative-gearing", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Argues the price problem lies elsewhere; even if true it does not bear on what the concession does.", votes: [3, 3, 3] },
  { from: "H-grandfathering-timid", to: "R-negative-gearing", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Says the change should go further, not that it should be reversed; counts against leaving the law as it is.", votes: [0, 2, 3] },
  { from: "H-treasury-rent", to: "H-ng-materially-affordable", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Treasury itself says the measures redistribute ownership rather than change supply or prices much.", votes: [1, 3, 1] },

  // --- what has happened since the change ------------------------------------
  { from: "H-investor-loans-fell", to: "H-ng-materially-affordable", relation: "SUPPORTS", strength: "RELEVANT", reason: "Shows first-home buyers face fewer rival bids from investors, though their own loans fell too." },
  { from: "H-investor-loans-fell", to: "H-rents-rise", relation: "SUPPORTS", strength: "RELEVANT", reason: "The retreat of investors that the argument predicts has begun." },
  { from: "H-rent-growth-slowed", to: "H-rents-rise", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Investors have pulled back and rents have not jumped, though the change has not started yet." },
  { from: "H-rates-not-tax", to: "H-ng-materially-affordable", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If rates caused the fall, it says little about what the tax change can do." },

  // --- the affordability claim has evidence against it -------------------------
  { from: "H-grattan-two-percent", to: "H-ng-materially-affordable", relation: "CONTRADICTS", strength: "RELEVANT", reason: "A 2 per cent effect is real but hard to call material against a decade of double-digit growth.", votes: [2, 4, 1] },

  // --- the rent objection has arguments both ways ----------------------------
  { from: "H-treasury-rent", to: "H-rents-rise", relation: "CONTRADICTS", strength: "RELEVANT", reason: "The official estimate of the rent effect is small.", votes: [2, 3, 0] },
  { from: "H-industry-modelling", to: "H-rents-rise", relation: "SUPPORTS", strength: "RELEVANT", reason: "The industry's estimate is several times Treasury's.", votes: [1, 3, 1] },
  { from: "H-quarantine-1985", to: "H-rents-rise", relation: "CONTRADICTS", strength: "RELEVANT", reason: "The only natural experiment shows rent rises tracked local vacancy, not the tax change.", votes: [3, 3, 1] },
  { from: "H-private-landlords", to: "H-rents-rise", relation: "SUPPORTS", strength: "RELEVANT", reason: "If individuals supply most rentals, a change to their incentives acts on most of the stock.", votes: [2, 4, 1] },

  // --- migration -------------------------------------------------------------
  { from: "H-supply-lagged", to: "R-migration", relation: "SUPPORTS", strength: "DECISIVE", reason: "Housing pressure is the main reason given for a cut.", votes: [6, 3, 1] },
  { from: "M-nom-double", to: "R-migration", relation: "SUPPORTS", strength: "RELEVANT", reason: "Shows how far above its usual level the intake went.", votes: [2, 4, 1] },
  { from: "M-entitled-to-decide", to: "R-migration", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "Supports the right to set a limit, without saying what the number should be.", votes: [2, 2, 5] },
  { from: "M-take-jobs", to: "R-migration", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "If it is true, a cut would help those workers.", votes: [1, 2, 4] },
  { from: "M-catch-up", to: "R-migration", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If the record year corrects itself, a lasting cut answers a temporary problem.", votes: [3, 4, 2] },
  { from: "M-cap-needs-student-cuts", to: "R-migration", relation: "CONTRADICTS", strength: "DECISIVE", contentiousAsOf: "2026-11-14", reason: "Names the main cost. Much of the debate is about whether it is worth paying.", votes: [4, 3, 1] },
  { from: "M-shortages", to: "R-migration", relation: "CONTRADICTS", strength: "RELEVANT", reason: "A cut that reached skilled workers would make shortages worse. Whether it has to is argued below.", votes: [2, 4, 2] },
  { from: "M-intl-ed-export", to: "R-migration", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Quantifies what a student-heavy cut would put at risk.", votes: [2, 4, 2] },

  // --- the contentious migration claim has its own argument -------------------------------
  { from: "M-budget-forecast", to: "R-migration", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If the number is already falling, a further cut may add cost for little gain.", votes: [2, 3, 1] },
  { from: "M-grattan-rents", to: "R-migration", relation: "SUPPORTS", strength: "RELEVANT", reason: "Shows the rent effect of lower migration is real, while putting a modest number on it.", votes: [1, 4, 1] },
  { from: "M-budget-forecast", to: "M-catch-up", relation: "SUPPORTS", strength: "RELEVANT", reason: "The forecast decline is what the catch-up explanation predicts.", votes: [1, 3, 0] },
  { from: "M-soft-caps", to: "M-cap-needs-student-cuts", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "Shows the student lever exists and is already in use, so a deeper cut would pull it harder.", votes: [0, 2, 3] },
  { from: "M-intl-ed-export", to: "M-cap-needs-student-cuts", relation: "SUPPORTS", strength: "DECISIVE", reason: "Shows why cutting student numbers is a cost and not a rounding error.", votes: [4, 2, 1] },
  { from: "M-skilled-minority", to: "M-shortages", relation: "CONTRADICTS", strength: "RELEVANT", reason: "The total can fall without touching skilled visas, so shortages need not follow.", votes: [2, 3, 1] },

  // --- housing supply has its own causes ---------------------------------------
  { from: "A-samuel-slow", to: "H-supply-lagged", relation: "SUPPORTS", strength: "RELEVANT", reason: "Approval delay is one of several constraints on how fast homes get built.", votes: [1, 4, 2] },
  { from: "M-nom-double", to: "H-supply-lagged", relation: "SUPPORTS", strength: "RELEVANT", reason: "The record intake increased the demand side of the shortfall in a single year.", votes: [2, 3, 2] },

  // --- approvals -------------------------------------------------------------
  { from: "A-delay-pre-referral", to: "R-approvals", relation: "CONTRADICTS", strength: "DECISIVE", contentiousAsOf: "2026-12-25", reason: "If most of the delay comes before a project is lodged, a faster clock does not touch it.", votes: [1, 3, 1] },
  { from: "A-gas-slow-lane", to: "R-approvals", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Some of the largest projects stay on the slower path.", votes: [1, 3, 0] },
  { from: "A-timeframes-cut", to: "R-approvals", relation: "SUPPORTS", strength: "RELEVANT", reason: "The quantified speed gain the reforms promise.", votes: [2, 3, 0] },
  { from: "A-delays-hit-renewables", to: "R-approvals", relation: "SUPPORTS", strength: "RELEVANT", reason: "The projects the energy transition depends on are the main beneficiaries of faster decisions.", votes: [1, 3, 1] },
  { from: "A-samuel-slow", to: "R-approvals", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "Establishes the problem the reforms answer; does not show they answer it.", votes: [0, 2, 3] },

  { from: "A-one-decision", to: "R-approvals", relation: "SUPPORTS", strength: "RELEVANT", reason: "Removes a whole step for the projects it covers, but only in states that sign." },

  // --- the contentious approvals claim rolls up the discretion facts ---------
  { from: "A-exemption-power", to: "A-minister-final", relation: "SUPPORTS", strength: "DECISIVE", reason: "The exemption is the mechanism by which the minister can route around the standards.", votes: [3, 2, 0] },
  { from: "A-epa-independence", to: "A-minister-final", relation: "SUPPORTS", strength: "RELEVANT", reason: "An agency directable on approvals cannot be the final decision-maker.", votes: [2, 3, 0] },
  { from: "A-aukus-precedent", to: "A-minister-final", relation: "CONTRADICTS", strength: "TANGENTIAL", reason: "Shows the kind of case the power is meant for; does not limit it to such cases.", votes: [0, 1, 3] },

  // --- the fossil-fuel exclusion is argued as a proposal ---------------------
  { from: "A-fossil-largest-impacts", to: "A-fossil-exclusion", relation: "SUPPORTS", strength: "DECISIVE", reason: "If these are the largest impacts, denying them the fast route protects most of what the Act exists for.", votes: [2, 2, 0] },
  { from: "A-gas-slow-lane", to: "A-fossil-exclusion", relation: "CONTRADICTS", strength: "RELEVANT", reason: "The exclusion collides with two other government policies that need gas supply.", votes: [1, 3, 0] },
  { from: "E-gas-firming", to: "A-gas-slow-lane", relation: "SUPPORTS", strength: "RELEVANT", reason: "The market operator's own plan is the evidence that gas is still relied on.", votes: [1, 2, 1] },

  // --- what could get through: one child per project type -------------------
  { from: "A-effect-clearing", to: "A-effects", relation: "SUPPORTS", strength: "RELEVANT", reason: "Bulk approval by plan is the clearest case of reduced project-level scrutiny.", votes: [2, 2, 0] },
  { from: "A-effect-critical-minerals", to: "A-effects", relation: "SUPPORTS", strength: "RELEVANT", reason: "Mines with real footprints are inside the fast routes.", votes: [1, 3, 0] },
  { from: "A-effect-renewables", to: "A-effects", relation: "SUPPORTS", strength: "RELEVANT", reason: "Habitat impacts do not disappear because the project is low-carbon.", votes: [1, 2, 1] },
  { from: "A-unacceptable-bar", to: "A-effects", relation: "SUPPORTS", strength: "RELEVANT", reason: "A higher bar for refusal means more of each kind gets through.", votes: [1, 2, 1] },
  { from: "A-standards-bind", to: "A-effects", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Every fast route except the exemption now has a floor the old Act lacked.", votes: [2, 3, 0] },


  // --- parking ---------------------------------------------------------------
  { from: "P-cost-per-space", to: "R-parking", relation: "SUPPORTS", strength: "DECISIVE", reason: "The affordability case rests on parking being expensive; this is the evidence that it is.", votes: [4, 3, 1] },
  { from: "P-auckland", to: "R-parking", relation: "SUPPORTS", strength: "RELEVANT", reason: "Shows the policy produces the intended change in provision in a comparable city.", votes: [2, 4, 1] },
  { from: "H-supply-lagged", to: "R-parking", relation: "SUPPORTS", strength: "RELEVANT", reason: "Anything that lowers the cost of building homes bears on the shortfall, though parking is one factor among many.", votes: [2, 4, 2] },
  { from: "P-market-provides", to: "R-parking", relation: "SUPPORTS", strength: "RELEVANT", reason: "Answers the fear that removal means no parking anywhere.", votes: [2, 4, 2] },
  { from: "P-spillover", to: "R-parking", relation: "CONTRADICTS", strength: "RELEVANT", contentiousAsOf: "2026-11-14", reason: "A genuine cost of the proposal, borne by people who did not choose it.", votes: [2, 4, 2] },
  { from: "P-suburbs-lack-transit", to: "R-parking", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Limits where the proposal's premise holds; it argues for a narrower policy rather than none.", votes: [2, 4, 1] },

  // --- the spillover objection has a rebuttal --------------------------------
  { from: "P-street-vacant", to: "P-spillover", relation: "CONTRADICTS", strength: "RELEVANT", reason: "If the street is largely empty at night, the cars have somewhere to go.", votes: [2, 3, 0] },
  { from: "P-built-to-minimum", to: "P-market-provides", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Buildings clustered at the minimum suggest the rule binds, so the market is not providing what buyers want.", votes: [1, 3, 1] },
  { from: "P-victoria-removed", to: "R-parking", relation: "SUPPORTS", strength: "RELEVANT", reason: "An Australian state has already done it where transport is good; the precedent is local now.", votes: [1, 4, 1] },
  { from: "P-unbundle", to: "R-parking", relation: "SUPPORTS", strength: "TANGENTIAL", reason: "A companion design that answers 'who pays' without touching minimums directly.", votes: [0, 2, 3] },
  { from: "P-manage-street", to: "P-spillover", relation: "CONTRADICTS", strength: "RELEVANT", reason: "Spillover is real only where the street is unmanaged, and managing it is within the same council's power.", votes: [2, 3, 1] },
];

// =============================================================================
// VALIDATION — fail loudly rather than seed something inconsistent
// =============================================================================

// New debates come last so that the example votes on the older ones do not move.
const claims: ClaimDef[] = [...originalClaims, ...newClaims];
const connections: ConnDef[] = [...originalConnections, ...newConnections];

/** A debate is about Australia unless it says otherwise. Any other claim takes the place of the debate it argues in, following the first path up. */
function placeOf(key: string, seen: string[] = []): Place {
  const claim = claims.find((c) => c.key === key);
  if (claim?.place) return claim.place;
  if (claim?.stage) return "AUSTRALIA";
  const parent = claim?.wayOf?.claim ?? connections.find((c) => c.from === key && !seen.includes(c.to))?.to;
  return parent ? placeOf(parent, [...seen, key]) : "AUSTRALIA";
}

function validate() {
  const keys = new Set<string>();
  const problems: string[] = [];

  for (const c of claims) {
    if (keys.has(c.key)) problems.push(`duplicate claim key ${c.key}`);
    keys.add(c.key);
    if (c.evidence.length === 0 && c.evidenceStrength !== "NONE") {
      problems.push(`${c.key}: evidence strength ${c.evidenceStrength} with no evidence items (must be NONE)`);
    }
    if (c.evidence.length > 0 && c.evidenceStrength === "NONE") {
      problems.push(`${c.key}: has evidence items but strength NONE`);
    }
    if (c.evidenceStrength === "STRONG" && !c.evidence.some((e) => e.url)) {
      problems.push(`${c.key}: STRONG evidence requires at least one item with a checkable URL`);
    }
    if (c.type === "FACT" && c.evidence.length === 0) {
      problems.push(`${c.key}: FACT claim with no evidence`);
    }
    if (c.key.startsWith("R-") && (!c.timeline || c.timeline.length === 0)) {
      problems.push(`${c.key}: root debate without a timeline`);
    }
    if (c.key.startsWith("R-") && !c.stage) problems.push(`${c.key}: root debate without a stage`);
    if (c.wayOf && c.type !== "PROPOSAL") problems.push(`${c.key}: only a proposal can be a way of doing another`);
    if (c.wayOf && !claims.some((x) => x.key === c.wayOf!.claim && !x.wayOf)) problems.push(`${c.key}: wayOf must name a general proposal`);
    for (const p of c.positions ?? []) {
      if (!/^https?:\/\//.test(p.url)) problems.push(`${c.key}: position of "${groups[p.group].name}" has no http(s) URL`);
    }
    for (const v of c.voices ?? []) {
      if ((v.kind === "party") !== !!v.by) problems.push(`${c.key}: "${v.title}" needs both the kind "party" and the party it is by`);
    }
    for (const d of [c.stage?.reviewOn, c.wayOf?.proposedOn, ...(c.positions ?? []).map((p) => p.asOf), ...(c.voices ?? []).map((v) => v.publishedOn)]) {
      if (d && !(/^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)))) problems.push(`${c.key}: "${d}" is not a date`);
    }
    if (c.votes && (c.votes.agree > c.votes.n || c.votes.well > c.votes.n)) {
      problems.push(`${c.key}: demo vote counts exceed total`);
    }
    for (const v of c.voices ?? []) {
      if (!/^https?:\/\//.test(v.url)) problems.push(`${c.key}: voice "${v.title}" has no http(s) URL`);
      if (v.votes && (v.votes.agree > v.votes.n || v.votes.well > v.votes.n)) problems.push(`${c.key}: voice vote counts exceed total`);
    }
  }
  for (const root of claims.filter((c) => c.key.startsWith("R-"))) {
    const marked = connections.filter((c) => c.to === root.key && c.contentiousAsOf).length;
    if (marked < 1 || marked > 2) problems.push(`${root.key}: expected 1–2 connections marked contentious, found ${marked}`);
  }

  const slugs = new Map<string, string>();
  for (const c of claims) {
    const slug = slugify(c.title);
    if (slugs.has(slug)) problems.push(`${c.key} and ${slugs.get(slug)} share the slug ${slug}`);
    slugs.set(slug, c.key);
  }

  const pairs = new Set<string>();
  for (const conn of connections) {
    if (!keys.has(conn.from)) problems.push(`connection from unknown claim ${conn.from}`);
    if (!keys.has(conn.to)) problems.push(`connection to unknown claim ${conn.to}`);
    if (conn.from === conn.to) problems.push(`self-connection on ${conn.from}`);
    const pair = `${conn.from}→${conn.to}`;
    if (pairs.has(pair)) problems.push(`duplicate connection ${pair}`);
    pairs.add(pair);
  }

  if (problems.length) {
    throw new Error(`Seed content failed validation:\n  - ${problems.join("\n  - ")}`);
  }
}

// =============================================================================
// WRITE
// =============================================================================

/** Voices are rated yes or no. */
function demoVoiceVotes(key: string, v: DemoVotes | undefined) {
  if (!DEMO_VOTES || !v) return [];
  const seed = nextSeed();
  const agree = boolSeries(v.n, v.agree, seed + 1);
  const well = boolSeries(v.n, v.well, seed + 7);
  const fresh = v.fresh === undefined ? null : boolSeries(v.n, v.fresh, seed + 13);
  return Array.from({ length: v.n }, (_, i) => ({
    voterId: `demo-${key}-${i}`,
    agree: agree[i],
    wellConstructed: well[i],
    ...(fresh ? { newArgument: fresh[i] } : {}),
  }));
}

/** Claims are rated from 1 to 5: a yes becomes 4 or 5 and a no 1 to 3, so the counts written in the content still hold. */
function demoClaimVotes(key: string, v: DemoVotes | undefined) {
  const score = (yes: boolean, i: number) => {
    const noise = Math.sin(i * 12.9898) * 43758.5453;
    const roll = noise - Math.floor(noise);
    if (yes) return roll < 0.6 ? 4 : 5;
    return roll < 0.45 ? 2 : roll < 0.75 ? 1 : 3;
  };
  const votes = demoVoiceVotes(key, v);
  const seed = seedCounter * 97;
  return votes.map((vote, i) => ({
    ...vote,
    agree: score(vote.agree, seed + i * 2),
    wellConstructed: score(vote.wellConstructed, seed + i * 2 + 1),
  }));
}

function demoStrengthVotes(pair: string, v: [number, number, number] | undefined) {
  if (!DEMO_VOTES || !v) return [];
  const [d, r, t] = v;
  const series: ConnectionStrength[] = seededShuffle(
    [...Array<ConnectionStrength>(d).fill("DECISIVE"), ...Array<ConnectionStrength>(r).fill("RELEVANT"), ...Array<ConnectionStrength>(t).fill("TANGENTIAL")],
    nextSeed(),
  );
  return series.map((value, i) => ({ voterId: `demo-${pair}-${i}`, value }));
}

function summarise() {
  const roots = claims.filter((c) => c.key.startsWith("R-"));
  const usedCount = connections.reduce<Record<string, number>>((acc, c) => ((acc[c.from] = (acc[c.from] ?? 0) + 1), acc), {});
  const reused = Object.entries(usedCount).filter(([, n]) => n > 1);
  const grandchildren = connections.filter((c) => !c.to.startsWith("R-")).length;
  const byType = claims.reduce<Record<string, number>>((acc, c) => ((acc[c.type] = (acc[c.type] ?? 0) + 1), acc), {});
  const byEvidence = claims.reduce<Record<string, number>>((acc, c) => ((acc[c.evidenceStrength] = (acc[c.evidenceStrength] ?? 0) + 1), acc), {});
  const quadrant = (v: DemoVotes) => {
    const a = v.agree / v.n >= 0.5;
    const w = v.well / v.n >= 0.5;
    return a && w ? "Compelling" : !a && w ? "Steelman" : a && !w ? "Partisan" : "Weak";
  };
  const byQuadrant = claims.reduce<Record<string, number>>((acc, c) => {
    if (c.votes) acc[quadrant(c.votes)] = (acc[quadrant(c.votes)] ?? 0) + 1;
    return acc;
  }, {});
  return { roots: roots.length, reused, grandchildren, byType, byEvidence, byQuadrant };
}

async function main() {
  validate();
  const s = summarise();

  if (process.env.SEED_DRY_RUN === "true") {
    console.log(`Dry run: content validates.`);
    console.log(`  ${claims.length} claims in ${s.roots} debates, ${connections.length} connections`);
    console.log(`  ${s.reused.length} claims used in more than one place: ${s.reused.map(([k, n]) => `${k}×${n}`).join(", ")}`);
    console.log(`  ${s.grandchildren} connections sit two or more levels below a debate root`);
    console.log(`  by type: ${JSON.stringify(s.byType)}`);
    console.log(`  by evidence: ${JSON.stringify(s.byEvidence)}`);
    console.log(`  demo-vote quadrants: ${JSON.stringify(s.byQuadrant)}`);
    return;
  }

  console.log("Clearing existing data...");
  await prisma.connectionStrengthVote.deleteMany();
  await prisma.connectionChallenge.deleteMany();
  await prisma.connectionRevision.deleteMany();
  await prisma.connection.deleteMany();
  await prisma.claimVote.deleteMany();
  await prisma.voiceVote.deleteMany();
  await prisma.voice.deleteMany();
  await prisma.claimRevert.deleteMany();
  await prisma.claimFlag.deleteMany();
  await prisma.claimRevision.deleteMany();
  await prisma.evidenceItem.deleteMany();
  await prisma.claimTimelineEvent.deleteMany();
  await prisma.claimPosition.deleteMany();
  await prisma.claim.updateMany({ data: { wayOfId: null } });
  await prisma.claim.deleteMany();
  await prisma.group.updateMany({ data: { branchOfId: null } });
  await prisma.group.deleteMany();

  const groupIds: Record<string, string> = {};
  for (const [key, { branchOf, ...g }] of Object.entries<GroupDef>(groups)) {
    const made = await prisma.group.create({ data: { ...g, slug: slugify(g.name), branchOfId: branchOf ? groupIds[branchOf] : null } });
    groupIds[key] = made.id;
  }

  console.log(`Seeding ${claims.length} claims (demo votes ${DEMO_VOTES ? "on" : "off"})...`);
  const ids: Record<string, string> = {};
  const now = Date.now();

  for (const c of claims) {
    const contestedAt = c.contested ? new Date(now - c.contested.hoursAgo * 3600_000) : null;
    const created = await prisma.claim.create({
      data: {
        slug: slugify(c.title),
        title: c.title,
        oneLiner: c.oneLiner,
        body: c.body,
        type: c.type,
        evidenceStrength: c.evidenceStrength,
        tags: c.tags,
        place: placeOf(c.key),
        stage: c.stage?.stage ?? null,
        stageNote: c.stage?.note ?? null,
        reviewOn: c.stage ? new Date(c.stage.reviewOn) : null,
        proposedById: c.wayOf ? groupIds[c.wayOf.proposedBy] : null,
        proposedOn: c.wayOf?.proposedOn ? new Date(c.wayOf.proposedOn) : null,
        target: c.wayOf?.target ?? null,
        proposalStatus: c.wayOf?.status ?? null,
        positions: {
          create: (c.positions ?? []).map((p, i) => ({
            groupId: groupIds[p.group],
            stance: p.stance,
            summary: p.summary,
            asOf: p.asOf ? new Date(p.asOf) : null,
            sourceTitle: p.source,
            url: p.url,
            sortOrder: i,
          })),
        },
        contextBackground: c.context,
        contextDisagreement: c.disagreement,
        contestedAt,
        contestedReason: c.contested?.reason ?? null,
        // Mirrors QUIET_PERIOD_MS in src/lib/contested.ts (7 days from entry).
        contestedUntil: contestedAt ? new Date(contestedAt.getTime() + 7 * 24 * 3600_000) : null,
        timeline: c.timeline ? { create: c.timeline.map((t, i) => ({ label: t.label, text: t.text, sortOrder: i })) } : undefined,
        evidenceItems: { create: c.evidence },
        voices: {
          create: (c.voices ?? []).map((v, i) => ({
            title: v.title,
            outlet: v.outlet,
            author: v.author ?? null,
            url: v.url,
            kind: v.kind,
            stance: v.stance,
            publishedOn: v.publishedOn ? new Date(v.publishedOn) : null,
            groupId: v.by ? groupIds[v.by] : null,
            adds: v.newArgument ?? adds[v.url] ?? null,
            isNew: !!v.newArgument,
            votes: { create: demoVoiceVotes(`${c.key}-voice-${i}`, v.votes) },
          })),
        },
        votes: { create: demoClaimVotes(c.key, c.votes) },
        revisions: { create: { ...AUTHOR, summary: "Initial claim", snapshot: {}, pending: false } },
        reverts: c.contested
          ? {
              create: c.contested.revertedBy.map((who, i) => ({
                revertedBy: who,
                createdAt: new Date(now - (c.contested!.hoursAgo + 1 + i) * 3600_000),
              })),
            }
          : undefined,
      },
    });
    ids[c.key] = created.id;
  }

  for (const c of claims) {
    if (c.wayOf) await prisma.claim.update({ where: { id: ids[c.key] }, data: { wayOfId: ids[c.wayOf.claim] } });
  }

  console.log(`Seeding ${connections.length} connections...`);
  for (const conn of connections) {
    await prisma.connection.create({
      data: {
        fromClaimId: ids[conn.from],
        toClaimId: ids[conn.to],
        relation: conn.relation,
        statedStrength: conn.strength,
        statedReason: conn.reason,
        contentiousAsOf: conn.contentiousAsOf ? new Date(conn.contentiousAsOf) : null,
        strengthVotes: { create: demoStrengthVotes(`${conn.from}-${conn.to}`, conn.votes) },
        revisions: { create: { ...AUTHOR, summary: "Initial connection", snapshot: {}, pending: false } },
      },
    });
  }

  const voiceCount = claims.reduce((n, c) => n + (c.voices?.length ?? 0), 0);
  console.log(`Done. ${claims.length} claims (${s.roots} debates), ${connections.length} connections, ${s.reused.length} claims used in more than one place, ${voiceCount} voices.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
