/**
 * Works out someone's electorates and council from their address, in their own
 * browser. The API sends every street in a postcode (backend/src/routes/areas.ts);
 * the street and number are matched here and are never sent anywhere.
 */

export const AREA_KEYS = [
  "postcode",
  "state",
  "federalElectorate",
  "stateElectorate",
  "upperHouseElectorate",
  "council",
  "ward",
  "neighbourhood",
  "region",
  "remoteness",
] as const;
export type AreaKey = (typeof AREA_KEYS)[number];
/** What is saved: the areas, and which set of boundaries they were read from. */
export type Areas = Record<AreaKey | "areasEdition", string>;
export const NO_AREAS = Object.fromEntries([...AREA_KEYS, "areasEdition"].map((key) => [key, ""])) as Areas;

/** An area, then the house numbers in it: first, last, and 2 for one side of the street or 1 for both. */
type Run = [area: number] | [area: number, from: number, to: number, step: 1 | 2];
/** One area for the whole street, or a list of runs where the street crosses a boundary. */
type Street = number | Run[];
export type PostcodeAreas = {
  postcode: string;
  state: string;
  edition: string;
  /** Each in the order of AREA_KEYS. Blank where too few addresses share it to be safe to keep. */
  areas: string[][];
  suburbs: Record<string, Record<string, Street>>;
};

const SHORT_TYPES: Record<string, string> = {
  AV: "AVENUE", AVE: "AVENUE", BVD: "BOULEVARD", BLVD: "BOULEVARD", CCT: "CIRCUIT", CIR: "CIRCLE", CL: "CLOSE", CR: "CRESCENT",
  CRES: "CRESCENT", CT: "COURT", DR: "DRIVE", DVE: "DRIVE", ESP: "ESPLANADE", GR: "GROVE", GVE: "GROVE", HWY: "HIGHWAY", LN: "LANE",
  PDE: "PARADE", PL: "PLACE", PKWY: "PARKWAY", RD: "ROAD", SQ: "SQUARE", ST: "STREET", TCE: "TERRACE", TRK: "TRACK", WY: "WAY",
};

function plain(street: string) {
  const words = street.toUpperCase().replace(/['’.]/g, "").replace(/[^A-Z0-9]+/g, " ").trim().split(" ");
  // The first word is never a type, so "St Georges Rd" keeps its "St".
  return words.map((word, i) => (i && SHORT_TYPES[word]) || word).join(" ");
}

/** Splits "3/12A Smith St" into its house number and street. */
export function splitAddress(text: string): { number: number | null; street: string } {
  const found = text.trim().match(/^(?:.*[/,]\s*)?(\d+)[A-Za-z]?(?:\s*-\s*\d+[A-Za-z]?)?\s+(\D.*)$/);
  return found ? { number: Number(found[1]), street: found[2] } : { number: null, street: text.trim() };
}

export type Match = {
  /** Every area the person could be in, given what they have typed. */
  areas: string[][];
  street: "none" | "unknown" | "found" | "needs-number";
};

export function matchAddress(data: PostcodeAreas, suburb: string, address: string): Match {
  const suburbs = suburb ? [data.suburbs[suburb] ?? {}] : Object.values(data.suburbs);
  const list = (indexes: Iterable<number>) => [...new Set(indexes)].map((i) => data.areas[i]);
  const areasOf = (street: Street) => (typeof street === "number" ? [street] : street.map((run) => run[0]));
  const everywhere = list(suburbs.flatMap((streets) => Object.values(streets).flatMap(areasOf)));

  const { number: typed, street } = splitAddress(address);
  let number = typed;
  if (!street) return { areas: everywhere, street: "none" };
  const find = (name: string) => suburbs.flatMap((streets) => Object.entries(streets).filter(([s]) => plain(s) === plain(name)).map(([, v]) => v));
  let found = find(street);
  if (!found.length && number !== null) {
    // Some streets start with a number themselves, such as "1st Avenue" or "42 Mile Road".
    const whole = find(address);
    if (whole.length) {
      found = whole;
      number = null;
    }
  }
  if (!found.length) return { areas: everywhere, street: "unknown" };

  const possible = list(found.flatMap(areasOf));
  if (possible.length === 1) return { areas: possible, street: "found" };
  if (number === null) return { areas: possible, street: "needs-number" };
  const house = number;
  const exact = list(
    found.flatMap((s) =>
      typeof s === "number" ? [s] : s.filter(([, from, to, step]) => from !== undefined && house >= from && house <= to! && (house - from) % step! === 0).map((run) => run[0])
    )
  );
  return { areas: exact.length ? exact : possible, street: "found" };
}

/** What is certain: the details that are the same in every area the person could be in. */
export function agreedAreas(data: PostcodeAreas, areas: string[][]): Areas {
  const agreed = AREA_KEYS.map((key, i) => [key, areas.length && areas.every((a) => a[i] === areas[0][i]) ? areas[0][i] : ""]);
  const result = { ...NO_AREAS, ...Object.fromEntries(agreed) } as Areas;
  // They told us these two. The postcode goes only if every match is too small a group to keep it.
  result.state ||= data.state;
  if (!areas.length || areas.some((a) => a[0])) result.postcode = data.postcode;
  return { ...result, areasEdition: data.edition };
}

export function choices(data: PostcodeAreas, key: AreaKey): string[] {
  const i = AREA_KEYS.indexOf(key);
  return [...new Set(data.areas.map((a) => a[i]))].filter(Boolean).sort();
}
