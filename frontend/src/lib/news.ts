import type { MyVote } from "./myVotes";
import { inPlace } from "./places";
import type { NewsItem, VoiceStance } from "./types";

/** The news page's lists and filters, and how they are written in the URL. */

export const NEWS_LISTS = [
  { key: "latest", title: "Latest", blurb: "The newest first. Everyone sees the same list." },
  { key: "other-side", title: "The other side", blurb: "Articles you might not agree with, the best made first." },
  { key: "persuasive", title: "Persuasive", blurb: "Articles that won over the most readers, whichever side they take." },
  { key: "new-arguments", title: "New arguments", blurb: "Articles that add something their debate did not already have." },
  {
    key: "parties",
    title: "From the parties",
    blurb: "Speeches and releases from parties, ministers and candidates. Every party is listed under the same rules.",
  },
] as const;

export type NewsList = (typeof NEWS_LISTS)[number]["key"];
export type Side = "SUPPORTS" | "CONTRADICTS";
export type NewsState = { list: NewsList; q: string; debate: string; tag: string; place: string; side: Side };

export const newsFrom = (p: URLSearchParams): NewsState => ({
  list: NEWS_LISTS.find((l) => l.key === p.get("list"))?.key ?? "latest",
  q: p.get("q") ?? "",
  debate: p.get("debate") ?? "",
  tag: p.get("tag")?.toUpperCase() ?? "",
  place: p.get("place")?.toUpperCase() ?? "",
  side: p.get("side") === "against" ? "CONTRADICTS" : "SUPPORTS",
});

export function newsParams(s: NewsState) {
  const p = new URLSearchParams();
  if (s.list !== "latest") p.set("list", s.list);
  if (s.q) p.set("q", s.q);
  if (s.debate) p.set("debate", s.debate);
  if (s.tag) p.set("tag", s.tag.toLowerCase());
  if (s.place) p.set("place", s.place.toLowerCase());
  if (s.list === "other-side" && s.side === "CONTRADICTS") p.set("side", "against");
  return p;
}

const isParty = (n: NewsItem) => n.kind === "party";
const byWellMade = (a: NewsItem, b: NewsItem) => score(b, "wellConstructedPct") - score(a, "wellConstructedPct");
const score = (n: NewsItem, key: "agreePct" | "wellConstructedPct") => n[key] ?? -1;

const OTHER: Record<Side, VoiceStance> = { SUPPORTS: "CONTRADICTS", CONTRADICTS: "SUPPORTS" };

/** Whether an article argues against how this person rated a claim it is about. A 3 takes no side. */
const arguesAgainst = (n: NewsItem, mine: ReadonlyMap<string, MyVote>) =>
  n.claims.some((c) => {
    const agree = mine.get(c.id)?.agree;
    if (!agree || agree === 3) return false;
    return c.stance === (agree > 3 ? "CONTRADICTS" : "SUPPORTS");
  });

/**
 * One list, filtered. `mine` is passed only when the reader has turned on using their own ratings. Party material is
 * left out of The other side, so that no party's posts are ever picked for someone by how they rated.
 */
export function newsFor(items: NewsItem[], s: NewsState, mine: ReadonlyMap<string, MyVote> | null) {
  const needle = s.q.trim().toLowerCase();
  const list = items.filter((n) => {
    if (needle && ![n.title, n.outlet, n.author ?? "", n.newArgument ?? "", ...n.claims.map((c) => c.title)].join(" ").toLowerCase().includes(needle)) return false;
    return n.claims.some(
      (c) => (!s.debate || c.debate.slug === s.debate) && (!s.tag || c.tags.includes(s.tag)) && (!s.place || inPlace(c.place, s.place)),
    );
  });
  // The order they arrive in is newest first, and sorting keeps it between equals.
  switch (s.list) {
    case "latest":
      return list;
    case "parties":
      return list.filter(isParty);
    case "persuasive":
      return list.filter((n) => score(n, "agreePct") >= 50).sort((a, b) => score(b, "agreePct") - score(a, "agreePct"));
    case "new-arguments":
      return list.filter((n) => n.newArgument || (n.newArgumentPct ?? 0) >= 50);
    case "other-side": {
      const independent = list.filter((n) => !isParty(n)).sort(byWellMade);
      if (mine) return independent.filter((n) => arguesAgainst(n, mine));
      if (!s.debate) return [];
      return independent.filter((n) => n.claims.some((c) => c.slug === s.debate && c.stance === OTHER[s.side]));
    }
  }
}
