import type { Place } from "../generated/prisma/enums.ts";

/**
 * Parties, governments and other groups that take public positions. A group is listed once it has a sourced position on
 * a claim (`positions` in the seed) or its own version of a proposal (`wayOf`).
 *
 * `color` is only for parties and the governments they form. It is close to the colour the party uses, darkened where
 * needed so that it shows on white. A state branch is its own group, because it can differ from its federal party.
 */
export type GroupDef = {
  name: string;
  kind: "Party" | "Government" | "Council" | "Industry group" | "Advocacy group";
  place: Place;
  about: string;
  color?: string;
  url?: string;
  /** The key of the party this is a state branch of. */
  branchOf?: string;
};

const LABOR = "#d3222e";
const COALITION = "#1c4f9c";
const GREENS = "#00834a";
const ONE_NATION = "#e8590c";

export const groups = {
  labor: { name: "Labor", kind: "Party", place: "AUSTRALIA", color: LABOR, url: "https://alp.org.au", about: "In government federally. What its ministers say is listed here too." },
  coalition: { name: "Coalition", kind: "Party", place: "AUSTRALIA", color: COALITION, url: "https://www.liberal.org.au", about: "The Liberal and National parties together. In opposition federally." },
  greens: { name: "Greens", kind: "Party", place: "AUSTRALIA", color: GREENS, url: "https://greens.org.au", about: "Has seats in the Senate, where Labor has needed its votes to pass several of the laws debated here." },
  oneNation: { name: "One Nation", kind: "Party", place: "AUSTRALIA", color: ONE_NATION, url: "https://www.onenation.org.au", about: "Led by Pauline Hanson. Has seats in the Senate." },
  vicLabor: { name: "Victorian Labor", kind: "Party", place: "VICTORIA", color: LABOR, branchOf: "labor", about: "Governed Victoria until the election of November 2026, which left it with three lower house seats." },
  vicCoalition: { name: "Victorian Coalition", kind: "Party", place: "VICTORIA", color: COALITION, branchOf: "coalition", about: "The Liberals and Nationals in Victoria. In government since the election of November 2026." },
  vicGreens: { name: "Victorian Greens", kind: "Party", place: "VICTORIA", color: GREENS, branchOf: "greens", about: "The official opposition in Victoria since the election of November 2026, with nine lower house seats." },
  qldGov: { name: "Queensland Government", kind: "Government", place: "QUEENSLAND", about: "The state government." },
  nswGov: { name: "New South Wales Government", kind: "Government", place: "NEW_SOUTH_WALES", about: "The state government, led by Labor." },
  ntGov: { name: "Northern Territory Government", kind: "Government", place: "NORTHERN_TERRITORY", about: "The territory government." },
  boroondara: { name: "Mayor of Boroondara", kind: "Council", place: "VICTORIA", about: "Speaks for a council in Melbourne's inner east." },
  bayside: { name: "Mayor of Bayside", kind: "Council", place: "VICTORIA", about: "Speaks for a council in Melbourne's south-east." },
  yimby: { name: "YIMBY Melbourne", kind: "Advocacy group", place: "VICTORIA", about: "Campaigns for more housing in established suburbs." },
  climateCouncil: { name: "Climate Council", kind: "Advocacy group", place: "AUSTRALIA", url: "https://www.climatecouncil.org.au", about: "Campaigns for action on climate change." },
  nationalSeniors: { name: "National Seniors Australia", kind: "Advocacy group", place: "AUSTRALIA", about: "Speaks for older Australians." },
  bca: { name: "Business Council of Australia", kind: "Industry group", place: "AUSTRALIA", about: "Speaks for large companies." },
  dca: { name: "Data Centres Australia", kind: "Industry group", place: "AUSTRALIA", about: "Speaks for data centre operators." },
  aep: { name: "Australian Energy Producers", kind: "Industry group", place: "AUSTRALIA", about: "Speaks for oil and gas companies." },
  propertyCouncil: { name: "Property Council of Australia", kind: "Industry group", place: "AUSTRALIA", url: "https://www.propertycouncil.com.au", about: "Speaks for property owners and developers." },
} satisfies Record<string, GroupDef>;

export type GroupKey = keyof typeof groups;
