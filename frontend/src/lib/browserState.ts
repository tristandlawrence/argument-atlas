import type { ClaimListItem } from "./types";

/** The claims browser's filters and order, and how they are written in the URL. */

export type View = "cards" | "table";
export type Sort = "raters" | "arguments" | "newest" | "alpha";
export type BrowserState = {
  view: View;
  q: string;
  tag: string | null;
  place: string | null;
  types: string[];
  evidence: string[];
  quadrants: string[];
  status: string[];
  sort: Sort;
  /** How many rows the list shows; "Show more" adds a page. */
  shown: number;
};

export const PAGE = 20;

export const NO_FILTERS: BrowserState = {
  view: "cards",
  q: "",
  tag: null,
  place: null,
  types: [],
  evidence: [],
  quadrants: [],
  status: [],
  sort: "raters",
  shown: PAGE,
};

export function toParams(s: BrowserState) {
  const p = new URLSearchParams();
  if (s.view !== "cards") p.set("view", s.view);
  if (s.q) p.set("q", s.q);
  if (s.tag) p.set("tag", s.tag.toLowerCase());
  if (s.place) p.set("place", s.place.toLowerCase());
  if (s.types.length) p.set("type", s.types.join(",").toLowerCase());
  if (s.evidence.length) p.set("evidence", s.evidence.join(",").toLowerCase());
  if (s.quadrants.length) p.set("quadrant", s.quadrants.join(",").toLowerCase());
  if (s.status.length) p.set("status", s.status.join(",").toLowerCase());
  if (s.sort !== "raters") p.set("sort", s.sort);
  if (s.shown > PAGE) p.set("show", String(s.shown));
  return p;
}

const upper = (v: string | null) =>
  (v ?? "")
    .split(",")
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);

export function fromParams(p: URLSearchParams): BrowserState {
  const sort = p.get("sort") ?? "";
  return {
    view: p.get("view") === "table" ? "table" : "cards",
    q: p.get("q") ?? "",
    tag: p.get("tag")?.toUpperCase() || null,
    place: p.get("place")?.toUpperCase() || null,
    types: upper(p.get("type")),
    evidence: upper(p.get("evidence")),
    quadrants: upper(p.get("quadrant")),
    status: upper(p.get("status")),
    sort: sort in BY ? (sort as Sort) : "raters",
    // So that going back from a claim returns to the same length of list.
    shown: Math.max(PAGE, Number(p.get("show")) || 0),
  };
}

/** The filters alone, for telling whether two states show the same claims. */
export const filtersOf = (s: BrowserState) => toParams({ ...s, view: "cards", sort: "raters", shown: PAGE }).toString();

export const BY: Record<Sort, (a: ClaimListItem, b: ClaimListItem) => number> = {
  raters: (a, b) => b.raterCount - a.raterCount || b.supportsCount + b.contradictsCount - (a.supportsCount + a.contradictsCount),
  arguments: (a, b) => b.supportsCount + b.contradictsCount - (a.supportsCount + a.contradictsCount) || b.raterCount - a.raterCount,
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  alpha: (a, b) => a.title.localeCompare(b.title),
};
