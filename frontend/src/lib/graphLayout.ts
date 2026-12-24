import type { GraphData, GraphEdge, GraphNode } from "./types";

/**
 * Where everything sits on the graph. Each debate gets its own region with its claims settled inside it, so the
 * map reads as a handful of debates before it reads as dots. The same data always gives the same map.
 */

export type Point = { x: number; y: number };
export type Region = { root: GraphNode | null; x: number; y: number; w: number; h: number };
/** `home` says which region each claim sits in. */
export type Layout = { at: Map<string, Point>; regions: Region[]; home: Map<string, number> };

const LABEL_ROOM = 64;
const INSET = 24;
/** Kept clear along the bottom for the key and the zoom buttons. */
const FOOT = 64;
const STEPS = 300;
const REST = { DECISIVE: 60, RELEVANT: 80, TANGENTIAL: 100 };

/** Walks outward from the starting claims, saying which start each claim was first reached from. */
function spread(edges: GraphEdge[], starts: string[], depth = Infinity): Map<string, string> {
  const owner = new Map(starts.map((id) => [id, id]));
  let frontier = starts;
  for (let d = 0; d < depth && frontier.length > 0; d++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const e of edges) {
        const other = e.from === id ? e.to : e.to === id ? e.from : null;
        if (other && !owner.has(other)) {
          owner.set(other, owner.get(id)!);
          next.push(other);
        }
      }
    }
    frontier = next;
  }
  return owner;
}

export function around(data: GraphData, id: string, depth: number): GraphData {
  const near = spread(data.edges, [id], depth);
  return { nodes: data.nodes.filter((n) => near.has(n.id)), edges: data.edges.filter((e) => near.has(e.from) && near.has(e.to)) };
}

/** Settles one debate's claims around its centre: everything pushes apart, connections pull together. */
function settle(ids: string[], centre: string | null, edges: GraphEdge[]): Point[] {
  const index = new Map(ids.map((id, i) => [id, i]));
  // A sunflower spiral: an even starting spread that needs no randomness.
  const p = ids.map((_, i) => ({ x: Math.cos(i * 2.4) * 24 * Math.sqrt(i), y: Math.sin(i * 2.4) * 24 * Math.sqrt(i), vx: 0, vy: 0 }));
  const links = edges.flatMap((e) => {
    const a = index.get(e.from);
    const b = index.get(e.to);
    return a === undefined || b === undefined ? [] : [{ a, b, rest: REST[e.strength] }];
  });
  for (let step = 0; step < STEPS; step++) {
    const heat = 1 - step / STEPS;
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) {
        const dx = p[j].x - p[i].x;
        const dy = p[j].y - p[i].y;
        const f = (2400 * heat) / Math.max(1, dx * dx + dy * dy) ** 1.5;
        p[i].vx -= dx * f;
        p[i].vy -= dy * f;
        p[j].vx += dx * f;
        p[j].vy += dy * f;
      }
    }
    for (const { a, b, rest } of links) {
      const dx = p[b].x - p[a].x;
      const dy = p[b].y - p[a].y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const f = ((d - rest) / d) * 0.06 * heat;
      p[a].vx += dx * f;
      p[a].vy += dy * f;
      p[b].vx -= dx * f;
      p[b].vy -= dy * f;
    }
    p.forEach((q, i) => {
      const pull = (ids[i] === centre ? 0.06 : 0.012) * heat;
      q.vx = (q.vx - q.x * pull) * 0.82;
      q.vy = (q.vy - q.y * pull) * 0.82;
      q.x += q.vx;
      q.y += q.vy;
    });
  }
  return p;
}

/** Lays the claims out to fill a canvas of this size. With a focus, that claim is the only centre. */
export function layOut(data: GraphData, width: number, height: number, focusId: string | null): Layout {
  // The API promises no order, so set one: the busiest debate first.
  const inOrder = [...data.nodes].sort((a, b) => b.raterCount - a.raterCount || a.slug.localeCompare(b.slug));
  const roots = inOrder.filter((n) => (focusId ? n.id === focusId : n.isRoot));
  const owner = spread(
    data.edges,
    roots.map((r) => r.id),
  );
  const groups: { root: GraphNode | null; ids: string[] }[] = roots.map((root) => ({
    root,
    ids: inOrder.filter((n) => owner.get(n.id) === root.id).map((n) => n.id),
  }));
  const loose = inOrder.filter((n) => !owner.has(n.id)).map((n) => n.id);
  if (loose.length > 0) groups.push({ root: null, ids: loose });

  const cols = Math.min(groups.length, width < height * 1.1 ? 2 : 3);
  const w = width / cols;
  const h = (height - FOOT) / Math.ceil(groups.length / cols);
  const at = new Map<string, Point>();
  const regions = groups.map(({ root, ids }, g) => {
    const region = { root, x: (g % cols) * w, y: Math.floor(g / cols) * h, w, h };
    const points = settle(ids, root?.id ?? null, data.edges);
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const room = focusId ? INSET : LABEL_ROOM;
    // One claim on its own has no extent to scale, so it sits in the middle.
    const place = (value: number, low: number, extent: number, start: number, length: number) =>
      extent < 1 ? start + length / 2 : start + ((value - low) / extent) * length;
    points.forEach((p, i) =>
      at.set(ids[i], {
        x: place(p.x, left, Math.max(...xs) - left, region.x + INSET, w - INSET * 2),
        y: place(p.y, top, Math.max(...ys) - top, region.y + room, h - room - INSET),
      }),
    );
    return region;
  });
  const home = new Map(groups.flatMap(({ ids }, g) => ids.map((id) => [id, g] as const)));
  return { at, regions, home };
}
