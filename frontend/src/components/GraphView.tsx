"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { TYPE_LABEL } from "@/lib/copy";
import { around, layOut, type Point, type Region } from "@/lib/graphLayout";
import type { GraphData, GraphEdge, GraphNode } from "@/lib/types";
import { usePanZoom, type View } from "@/lib/usePanZoom";
import styles from "./GraphView.module.css";

/**
 * A map of every claim and connection, one region per debate. Tap a debate to zoom in, tap a circle to read the
 * claim and what it is connected to. Edges keep the row language: green supports, red contradicts, thickness by
 * stated strength, dashed accent where editors have marked the connection contentious.
 */

const STRENGTH_WIDTH: Record<string, number> = { DECISIVE: 3, RELEVANT: 1.75, TANGENTIAL: 1 };
const STRENGTH_ORDER = ["DECISIVE", "RELEVANT", "TANGENTIAL"];
const TYPES = ["FACT", "OPINION", "VALUE", "PROPOSAL"];
const PHONE = 720;
const TAP_REACH = 28;
const PANEL_WIDTH = 360;
/** Zoomed in past this, circles start to carry their titles. */
const LABEL_ZOOM = 1.5;
const LABEL = { w: 150, h: 36 };

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export function GraphView({ data, focusSlug, initialTag }: { data: GraphData; focusSlug?: string; initialTag?: string }) {
  const focus = useMemo(() => data.nodes.find((n) => n.slug === focusSlug) ?? null, [data, focusSlug]);
  const [depth, setDepth] = useState(2);
  const [tag, setTag] = useState(initialTag ?? "");
  const [types, setTypes] = useState(TYPES);
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(focus?.id ?? null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(canvasRef.current!);
    return () => observer.disconnect();
  }, []);

  const graph = useMemo(() => (focus ? around(data, focus.id, depth) : data), [data, focus, depth]);
  const layout = useMemo(() => (size ? layOut(graph, size.w, size.h, focus?.id ?? null) : null), [graph, size, focus]);
  const tags = useMemo(() => [...new Set(data.nodes.flatMap((n) => n.tags))].sort(), [data]);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);

  const nodes = graph.nodes.filter((n) => types.includes(n.type));
  const shown = new Set(nodes.map((n) => n.id));
  const edges = graph.edges.filter((e) => shown.has(e.from) && shown.has(e.to));
  const phone = size !== null && size.w <= PHONE;

  const { view, glide, zoomBy, reset, handlers } = usePanZoom(canvasRef, size, (x, y) => select(nearest(x, y)));
  const place = (id: string): Point | null => {
    const p = layout?.at.get(id);
    return p ? { x: p.x * view.k + view.x, y: p.y * view.k + view.y } : null;
  };

  function nearest(x: number, y: number): string | null {
    let best: string | null = null;
    let reach = TAP_REACH;
    for (const n of nodes) {
      const p = place(n.id);
      const d = p ? Math.hypot(p.x - x, p.y - y) : Infinity;
      if (d < reach) [best, reach] = [n.id, d];
    }
    return best;
  }

  /** Opens a claim's details and brings it into the part of the canvas they leave free. */
  function select(id: string | null) {
    setSelected(id);
    const p = id ? layout?.at.get(id) : null;
    if (!p || !size) return;
    const k = Math.max(view.k, 2);
    const free = phone ? { x: size.w / 2, y: size.h * 0.24 } : { x: (size.w - PANEL_WIDTH) / 2, y: size.h / 2 };
    glide({ k, x: free.x - p.x * k, y: free.y - p.y * k });
  }

  function zoomTo(r: Region) {
    if (!size) return;
    setSelected(null);
    const k = Math.min(size.w / r.w, size.h / r.h);
    glide({ k, x: size.w / 2 - (r.x + r.w / 2) * k, y: size.h / 2 - (r.y + r.h / 2) * k });
  }

  const active = hover ?? selected;
  const lit = active ? new Set([active, ...edges.flatMap((e) => (e.from === active ? [e.to] : e.to === active ? [e.from] : []))]) : null;
  const isDim = (n: GraphNode) => (lit ? !lit.has(n.id) : tag !== "" && !n.tags.includes(tag));
  const radius = (n: GraphNode) =>
    (4 + Math.log2(1 + n.raterCount) * 1.2 + (n.isRoot ? 4 : 0) + Math.min(n.arguedByCount, 6) * 0.4) *
    (phone ? 0.75 : 1) *
    Math.min(1.5, Math.sqrt(view.k));

  const current = selected ? byId.get(selected) : undefined;
  const regions = focus ? [] : (layout?.regions.filter((r) => r.root) ?? []);
  const labels = size ? pickLabels({ nodes, place, radius, size, view, regions, active, selected, lit, isDim }) : [];
  const steps = (n: number) => `${n} ${n === 1 ? "step" : "steps"}`;

  return (
    <main className={styles.main}>
      <div className={styles.topBar}>
        <h1 className={styles.heading}>{focus ? "Around one claim" : "Graph"}</h1>
        <p className={`${styles.sub} ${focus ? "" : styles.intro}`}>
          {focus ? (
            <Link href="/graph">Show whole atlas</Link>
          ) : (
            <>
              {nodes.length} claims, {edges.length} connections. Choose a debate to zoom in, or a circle to read the claim.
            </>
          )}
        </p>
        <div className={styles.filters}>
          {focus ? (
            <select className={styles.select} aria-label="How far to look" value={depth} onChange={(e) => setDepth(Number(e.target.value))}>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  Within {steps(n)}
                </option>
              ))}
            </select>
          ) : (
            <select className={styles.select} aria-label="Topic" value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">All topics</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {sentence(t)}
                </option>
              ))}
            </select>
          )}
          <div className={styles.types} role="group" aria-label="Types shown">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={styles.type}
                aria-pressed={types.includes(t)}
                onClick={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])}
              >
                <span className={`${styles.swatch} ${styles[`sw${t}`]}`} aria-hidden="true" />
                {TYPE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.stage}>
        <div className={styles.canvas} ref={canvasRef} {...handlers}>
          {size && layout && (
            <svg width={size.w} height={size.h} role="group" aria-label="Claims and their connections">
              <defs>
                {/* Proposal nodes use the same hatch texture as the proposal badge. */}
                <pattern id="proposal-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="5" height="5" className={styles.hatchBg} />
                  <rect width="2" height="5" className={styles.hatchFg} />
                </pattern>
              </defs>
              {edges.map((e) => {
                const a = place(e.from);
                const b = place(e.to);
                if (!a || !b) return null;
                // Links between debates matter once you ask about a claim; until then they only cross out the names.
                const away = !active && !focus && layout.home.get(e.from) !== layout.home.get(e.to);
                const dim = active ? e.from !== active && e.to !== active : isDim(byId.get(e.from)!) && isDim(byId.get(e.to)!);
                return (
                  <line
                    key={e.id}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    className={e.contentious ? styles.contentious : EDGE_CLASS[e.relation]}
                    strokeWidth={STRENGTH_WIDTH[e.strength]}
                    opacity={dim ? 0.1 : away ? 0.2 : 0.65}
                  />
                );
              })}
              {nodes.map((n) => {
                const p = place(n.id);
                if (!p) return null;
                const r = radius(n);
                return (
                  <g
                    key={n.id}
                    transform={`translate(${p.x} ${p.y})`}
                    className={styles.node}
                    opacity={isDim(n) ? 0.2 : 1}
                    tabIndex={0}
                    role="button"
                    aria-label={n.title}
                    aria-pressed={selected === n.id}
                    onPointerEnter={(ev) => ev.pointerType === "mouse" && setHover(n.id)}
                    onPointerLeave={() => setHover(null)}
                    onClick={() => select(n.id)}
                    onKeyDown={(ev) => {
                      if (ev.key !== "Enter" && ev.key !== " ") return;
                      ev.preventDefault();
                      select(n.id);
                    }}
                  >
                    <circle r={r + 5} className={selected === n.id ? styles.chosen : styles.halo} />
                    {n.isRoot && <circle r={r + 3} className={styles.rootRing} />}
                    <circle r={r} className={styles[`n${n.type}`]} />
                  </g>
                );
              })}
            </svg>
          )}
          {labels.map((l) => (
            <span key={l.id} className={styles.label} data-strong={l.id === active || undefined} style={{ left: l.x, top: l.y, width: LABEL.w }}>
              {l.title}
            </span>
          ))}
        </div>

        {regions.map((r) => (
          <button
            key={r.root!.id}
            type="button"
            className={styles.debate}
            data-dim={(lit && !lit.has(r.root!.id)) || undefined}
            style={{ left: r.x * view.k + view.x, top: r.y * view.k + view.y, width: r.w }}
            onClick={() => zoomTo(r)}
          >
            <span>{r.root!.title}</span>
          </button>
        ))}

        <div className={styles.legend} aria-hidden="true">
          <span className={styles.keySupports}>Supports</span>
          <span className={styles.keyContradicts}>Contradicts</span>
          <span className={styles.keyContentious}>Contentious</span>
          <span className={styles.keyNote}>Thicker is more decisive</span>
        </div>

        <div className={styles.zoom} data-shifted={current ? true : undefined}>
          <button type="button" onClick={() => zoomBy(1.6)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => zoomBy(1 / 1.6)} aria-label="Zoom out" disabled={view.k <= 1}>
            −
          </button>
          <button type="button" onClick={reset} disabled={view.k <= 1}>
            Fit
          </button>
        </div>

        {current && <ClaimDetails key={current.id} node={current} edges={edges} byId={byId} onSelect={select} isFocus={focus?.id === current.id} />}
      </div>
    </main>
  );
}

type LabelInput = {
  nodes: GraphNode[];
  place: (id: string) => Point | null;
  radius: (n: GraphNode) => number;
  size: { w: number; h: number };
  view: View;
  regions: Region[];
  active: string | null;
  selected: string | null;
  lit: Set<string> | null;
  isDim: (n: GraphNode) => boolean;
};

/** Titles for as many circles as have room, the most connected first, so that no title ever covers another or a circle. */
function pickLabels({ nodes, place, radius, size, view, regions, active, selected, lit, isDim }: LabelInput) {
  const circles = nodes.flatMap((n) => {
    const p = place(n.id);
    const r = radius(n);
    return p ? [{ x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 }] : [];
  });
  const headings = regions.map((r) => ({ x: r.x * view.k + view.x, y: r.y * view.k + view.y, w: r.w, h: 56 }));
  const taken = [...headings, ...circles];
  const headed = new Set(regions.map((r) => r.root!.id));
  const rank = (n: GraphNode) => (n.id === active ? 1000 : 0) + (lit?.has(n.id) ? 500 : 0) + n.arguedByCount + n.usedInCount;
  const crowded = view.k < LABEL_ZOOM && nodes.length > 30;
  return (
    nodes
      // The details panel already names the selected claim.
      .filter((n) => n.id !== selected)
      .filter((n) => n.id === active || (!isDim(n) && !crowded && !headed.has(n.id)))
      .sort((a, b) => rank(b) - rank(a))
      .flatMap((n) => {
        const p = place(n.id);
        if (!p || p.x < 0 || p.x > size.w || p.y < 0 || p.y > size.h) return [];
        const box = {
          x: Math.min(size.w - LABEL.w - 4, Math.max(4, p.x - LABEL.w / 2)),
          y: p.y + radius(n) + 4,
          w: LABEL.w,
          h: n.id === active ? LABEL.h * 2 : LABEL.h,
        };
        const hit = taken.some((t) => box.x < t.x + t.w && t.x < box.x + box.w && box.y < t.y + t.h && t.y < box.y + box.h);
        if (hit && n.id !== active) return [];
        taken.push(box);
        return [{ id: n.id, title: n.title, x: box.x, y: box.y }];
      })
  );
}

const EDGE_CLASS = { SUPPORTS: styles.supports, CONTRADICTS: styles.contradicts, WAY_OF: styles.wayOf };

function ClaimDetails({
  node,
  edges,
  byId,
  onSelect,
  isFocus,
}: {
  node: GraphNode;
  edges: GraphEdge[];
  byId: Map<string, GraphNode>;
  onSelect: (id: string | null) => void;
  isFocus: boolean;
}) {
  const groups = [
    { title: "Supported by", rows: edges.filter((e) => e.to === node.id && e.relation === "SUPPORTS").map((e) => ({ e, other: e.from })) },
    { title: "Contradicted by", rows: edges.filter((e) => e.to === node.id && e.relation === "CONTRADICTS").map((e) => ({ e, other: e.from })) },
    { title: "Used to support", rows: edges.filter((e) => e.from === node.id && e.relation === "SUPPORTS").map((e) => ({ e, other: e.to })) },
    { title: "Used to contradict", rows: edges.filter((e) => e.from === node.id && e.relation === "CONTRADICTS").map((e) => ({ e, other: e.to })) },
    { title: "Ways of doing this", rows: edges.filter((e) => e.to === node.id && e.relation === "WAY_OF").map((e) => ({ e, other: e.from })) },
    { title: "One way of doing", rows: edges.filter((e) => e.from === node.id && e.relation === "WAY_OF").map((e) => ({ e, other: e.to })) },
  ].filter((g) => g.rows.length > 0);

  return (
    <aside className={styles.details} aria-label="Claim details">
      <div className={styles.detailsTop}>
        <p className={styles.meta}>
          {node.isRoot ? "Debate, " : ""}
          {node.isRoot ? TYPE_LABEL[node.type].toLowerCase() : TYPE_LABEL[node.type]} · {node.tags.map(sentence).join(", ")}
        </p>
        <button type="button" className={styles.close} onClick={() => onSelect(null)}>
          Close
        </button>
      </div>
      <h2 className={styles.detailsTitle}>{node.title}</h2>
      <div className={styles.actions}>
        <Link href={`/claim/${node.slug}`} className={styles.open}>
          Open this claim
        </Link>
        {!isFocus && <Link href={`/graph?focus=${node.slug}`}>Show only what’s around it</Link>}
      </div>
      {groups.map((g) => (
        <section key={g.title} className={styles.group}>
          <h3>{g.title}</h3>
          <ul>
            {g.rows
              .sort((a, b) => STRENGTH_ORDER.indexOf(a.e.strength) - STRENGTH_ORDER.indexOf(b.e.strength))
              .map(({ e, other }) => (
                <li key={e.id}>
                  <button
                    type="button"
                    className={styles.neighbour}
                    data-relation={e.relation}
                    data-strength={e.strength}
                    onClick={() => onSelect(other)}
                  >
                    {byId.get(other)!.title}
                    <span>
                      {e.relation !== "WAY_OF" && sentence(e.strength)}
                      {e.contentious ? ", contentious" : ""}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </aside>
  );
}
