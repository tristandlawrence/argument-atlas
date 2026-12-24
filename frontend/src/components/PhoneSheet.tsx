"use client";

import { useEffect, useRef, useState } from "react";
import { RowMarks } from "./ConnectionRowList";
import { HoverCard } from "./HoverCard";
import { STRENGTH_LABEL, STRENGTH_ROW_COPY, TYPE_LABEL } from "@/lib/copy";
import { SheetZoom, type ZoomStop } from "@/lib/sheetZoom";
import type { ConnectionRow, ConnectionStrength } from "@/lib/types";
import styles from "./PhoneSheet.module.css";

export type SheetSide = { key: "supports" | "contradicts"; rows: ConnectionRow[] };

const STOP: Record<SheetSide["key"], ZoomStop> = { supports: 1, contradicts: -1 };

/**
 * The weighing sheet on a phone. Both sides show at once, every title in full;
 * swiping (or tapping a card or heading) zooms one side into summaries while
 * the other folds to its card edges, so neither side is ever out of sight.
 */
export function PhoneSheet({ sides, tiers, onMutated }: { sides: SheetSide[]; tiers: ConnectionStrength[]; onMutated: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<SheetZoom | null>(null);
  const [stop, setStop] = useState<ZoomStop>(0);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const zoom = new SheetZoom(sheetRef.current!, (next) => {
      setStop(next);
      setOpenId(null);
    });
    zoomRef.current = zoom;
    return () => zoom.destroy();
  }, []);

  // Each card holds both versions of itself; the stylesheet moves between their heights.
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const face = target as HTMLElement;
        face.parentElement!.style.setProperty(face.dataset.face!, String(face.offsetHeight));
      }
    });
    sheetRef.current!.querySelectorAll("[data-face]").forEach((face) => observer.observe(face));
    return () => observer.disconnect();
  }, [sides, tiers]);

  function tap(side: SheetSide["key"], el: HTMLElement, id?: string) {
    const zoom = zoomRef.current;
    if (!zoom) return;
    if (zoom.dragged) {
      zoom.dragged = false;
      return;
    }
    if (id && stop === STOP[side]) setOpenId(openId === id ? null : id);
    else zoom.go(stop === 0 ? STOP[side] : 0, id ? el : null);
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.sheet} ref={sheetRef}>
        <div className={`${styles.pair} ${styles.heads}`}>
          {sides.map((s) => (
            <h2 key={s.key} className={styles.side} data-of={s.key}>
              <button type="button" className={styles.head} aria-pressed={stop === STOP[s.key]} onClick={(e) => tap(s.key, e.currentTarget)}>
                <span>{s.rows.length}</span>
                <span className={styles.headWord}>{s.key === "supports" ? "Supports" : "Contradicts"}</span>
              </button>
            </h2>
          ))}
        </div>
        <p className={styles.hint}>
          {stop === 0 ? "Swipe either way to read one side." : "Tap an argument to rate it, or swipe back."}
        </p>
        {tiers.map((strength) => (
          <div key={strength} className={styles.tier}>
            <h3 className={styles.tierHeading}>
              {STRENGTH_LABEL[strength]}
              <span className={styles.tierCopy}>{STRENGTH_ROW_COPY[strength]}</span>
            </h3>
            <div className={styles.pair}>
              {sides.map((s) => {
                const rows = s.rows.filter((r) => r.statedStrength === strength);
                return (
                  <div key={s.key} className={`${styles.side} ${styles.column}`} data-of={s.key}>
                    {rows.length === 0 && (
                      <p className={styles.gap}>
                        <span>No {STRENGTH_LABEL[strength].toLowerCase()} case yet</span>
                      </p>
                    )}
                    {rows.map((row) => {
                      const c = row.claimItself;
                      const isOpen = openId === row.connectionId;
                      return (
                        <div key={row.connectionId} data-anchor>
                          <button
                            type="button"
                            className={styles.card}
                            style={{ borderTopWidth: row.weight }}
                            aria-expanded={stop === STOP[s.key] ? isOpen : undefined}
                            onClick={(e) => tap(s.key, e.currentTarget.parentElement!, row.connectionId)}
                          >
                            <span className={styles.small} data-face="--small" aria-hidden="true">
                              {row.otherClaim.title}
                              {row.contentious && !row.contentious.reviewDue && <span className={styles.live}>Contentious</span>}
                            </span>
                            <span className={styles.big} data-face="--big">
                              <span className={styles.bigTitle}>{row.otherClaim.title}</span>
                              <span className={styles.summary}>{c.oneLiner}</span>
                              <span className={styles.meta}>
                                {TYPE_LABEL[c.type]}
                                {c.raterCount > 0 ? `. ${c.agreePct}% agree, ${c.wellConstructedPct}% well made` : ". Not yet rated"}
                              </span>
                              <span className={styles.marks}>
                                <RowMarks row={row} />
                              </span>
                            </span>
                          </button>
                          {isOpen && <HoverCard row={row} inline onMutated={onMutated} />}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
