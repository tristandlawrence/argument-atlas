import type { ClaimListItem, ConnectionRelation, ConnectionStrength, GraphData } from "./types";

type Link = { relation: ConnectionRelation; strength: ConnectionStrength };

/** A claim with what a card draws: the arguments beneath it, and what it argues for or against itself. */
export type CardArgument = Link & { claim: ClaimListItem };
export type CardClaim = ClaimListItem & { args: CardArgument[]; arguesIn: (Link & { title: string })[] };

const MIN_RATERS = 5;

/** One argument is no more than its label says; two or more have a shape worth drawing. */
export const isCaseInteresting = (c: CardClaim) => c.args.length >= 2;

/** Ratings are worth drawing when enough people are split, or when agreeing and thinking it well made part ways. */
export const isRatingInteresting = (c: CardClaim) =>
  c.raterCount >= MIN_RATERS &&
  c.agreePct !== null &&
  c.wellConstructedPct !== null &&
  (Math.abs(c.agreePct - 50) <= 20 || Math.abs(c.agreePct - c.wellConstructedPct) >= 25);

const ORDER: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];

export function toCards(claims: ClaimListItem[], graph: GraphData): CardClaim[] {
  const titles = new Map(graph.nodes.map((n) => [n.id, n.title]));
  const byId = new Map(claims.map((c) => [c.id, c]));
  return claims.map((c) => ({
    ...c,
    args: graph.edges.flatMap(({ from, to, relation, strength }) => {
      const claim = to === c.id && byId.get(from);
      return claim && relation !== "WAY_OF" ? [{ relation, strength, claim }] : [];
    }),
    arguesIn: graph.edges
      .flatMap(({ from, to, relation, strength }) => (from === c.id && relation !== "WAY_OF" ? [{ relation, strength, title: titles.get(to) ?? "" }] : []))
      .sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength)),
  }));
}
