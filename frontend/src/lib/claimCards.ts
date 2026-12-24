import type { ClaimListItem, ConnectionRelation, ConnectionStrength, GraphData } from "./types";

type Link = { relation: ConnectionRelation; strength: ConnectionStrength };

/** A claim with what a card draws: the arguments beneath it, and what it argues for or against itself. */
export type CardClaim = ClaimListItem & { args: Link[]; arguesIn: (Link & { title: string })[] };

const ORDER: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];

export function toCards(claims: ClaimListItem[], graph: GraphData): CardClaim[] {
  const titles = new Map(graph.nodes.map((n) => [n.id, n.title]));
  return claims.map((c) => ({
    ...c,
    args: graph.edges.filter((e) => e.to === c.id).map(({ relation, strength }) => ({ relation, strength })),
    arguesIn: graph.edges
      .filter((e) => e.from === c.id)
      .sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength))
      .map(({ to, relation, strength }) => ({ relation, strength, title: titles.get(to) ?? "" })),
  }));
}
