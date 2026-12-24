import type { Place } from "./types";

export const PLACE_LABEL: Record<Place, string> = {
  AUSTRALIA: "Australia",
  NEW_SOUTH_WALES: "New South Wales",
  VICTORIA: "Victoria",
  QUEENSLAND: "Queensland",
  WESTERN_AUSTRALIA: "Western Australia",
  SOUTH_AUSTRALIA: "South Australia",
  TASMANIA: "Tasmania",
  AUSTRALIAN_CAPITAL_TERRITORY: "Australian Capital Territory",
  NORTHERN_TERRITORY: "Northern Territory",
  UNITED_STATES: "United States",
  WORLD: "Worldwide",
};

export const PLACES = Object.keys(PLACE_LABEL) as Place[];

/** The states and territories, which choosing Australia includes. */
const IN_AUSTRALIA = PLACES.slice(1, PLACES.indexOf("UNITED_STATES"));

/** Whether something about `place` shows when the reader has chosen `chosen`. A country includes its states, not the other way round. */
export const inPlace = (place: Place, chosen: string) => place === chosen || (chosen === "AUSTRALIA" && IN_AUSTRALIA.includes(place));
