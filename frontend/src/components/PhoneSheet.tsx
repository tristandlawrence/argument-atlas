"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { RowMarks } from "./ConnectionRowList";
import { EvidenceBadge, TypeBadge } from "./ClassificationBadge";
import { OwnArguments, RelationBand } from "./HoverCard";
import { Markdown } from "./Markdown";
import { ScoreBar } from "./ScoreBar";
import { TwoAxisPlot } from "./TwoAxisPlot";
import { AGREE_TOOLTIP, STRENGTH_LABEL, STRENGTH_ROW_COPY, WELL_CONSTRUCTED_TOOLTIP } from "@/lib/copy";
import { SheetZoom, type ZoomStop } from "@/lib/sheetZoom";
import type { ConnectionRow, ConnectionStrength } from "@/lib/types";
import styles from "./PhoneSheet.module.css";

export type SheetSide = { key: "supports" | "contradicts"; rows: ConnectionRow[] };

const STOP: Record<SheetSide["key"], ZoomStop> = { supports: 1, contradicts: -1 };

/**
 * The weighing sheet on a phone. Both sides show at once, every title in full;
 * swiping (or tapping a card or heading) zooms one side into everything the
 * desktop hover card shows, while the other folds to its card edges, so neither side is ever out of sight.
 */
export function PhoneSheet({ sides, tiers, onMutated }: { sides: SheetSide[]; tiers: ConnectionStrength[]; onMutated: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<SheetZoom | null>(null);
  const tapped = useRef<HTMLElement | null>(null);
  const [stop, setStop] = useState<ZoomStop>(0);
  const [ratingId, setRatingId] = useState<string | null>(null);

  useEffect(() => {
    const zoom = new SheetZoom(sheetRef.current!, (next) => {
      setStop(next);
      setRatingId(null);
    });
    zoomRef.current = zoom;
    return () => zoom.destroy();
  }, []);

  // The tapped title goes inert as its card opens, so hand its focus to the open card.
  useEffect(() => {
    tapped.current?.querySelector("a")?.focus({ preventScroll: true });
    tapped.current = null;
  }, [stop]);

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

  return (
    <div className={styles.wrap}>
      <div className={styles.sheet} ref={sheetRef}>
        <div className={`${styles.pair} ${styles.heads}`}>
          {sides.map((s) => (
            <h2 key={s.key} className={styles.side} data-of={s.key}>
              <button
                type="button"
                className={styles.head}
                aria-pressed={stop === STOP[s.key]}
                onClick={() => zoomRef.current?.toggle(STOP[s.key], window.innerHeight / 2)}
              >
                <span>{s.rows.length}</span>
                <span className={styles.headWord}>{s.key === "supports" ? "Supports" : "Contradicts"}</span>
              </button>
            </h2>
          ))}
        </div>
        <p className={styles.hint}>{stop === 0 ? "Swipe either way to read one side." : "Swipe back to see both sides."}</p>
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
                    {rows.map((row) => (
                      <div key={row.connectionId} className={styles.card} style={{ borderTopWidth: row.weight }} data-stop={STOP[s.key]}>
                        <button
                          type="button"
                          className={styles.small}
                          data-face="--small"
                          inert={stop === STOP[s.key]}
                          onClick={(e) => {
                            const box = e.currentTarget.getBoundingClientRect();
                            tapped.current = stop === 0 ? e.currentTarget.parentElement : null;
                            // Not the pointer's position: a keyboard or screen reader press has none.
                            zoomRef.current?.toggle(STOP[s.key], box.top + box.height / 2);
                          }}
                        >
                          {row.otherClaim.title}
                          {row.contentious && !row.contentious.reviewDue && <span className={styles.live}>Contentious</span>}
                        </button>
                        <div className={styles.big} data-face="--big" inert={stop !== STOP[s.key]}>
                          <Detail row={row} rating={ratingId === row.connectionId} onRate={() => setRatingId(row.connectionId)} onMutated={onMutated} />
                        </div>
                      </div>
                    ))}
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

/** The zoomed card: the hover card's two questions, with the rating controls one tap away. */
function Detail({ row, rating, onRate, onMutated }: { row: ConnectionRow; rating: boolean; onRate: () => void; onMutated: () => void }) {
  const claim = row.claimItself;
  const votes = row.strengthDistribution.reduce((n, d) => n + d.count, 0);
  return (
    <>
      <div className={styles.detail}>
        <h4 className={styles.bigTitle}>
          <Link href={`/claim/${claim.slug}`}>{row.otherClaim.title}</Link>
        </h4>
        <div className={styles.meta}>
          <TypeBadge type={claim.type} plain />
          <EvidenceBadge evidenceStrength={claim.evidenceStrength} plain />
          <RowMarks row={row} />
        </div>
        <Markdown source={claim.body} className={styles.body} />
        {claim.raterCount > 0 ? (
          <div className={styles.scores}>
            <div className={styles.bars}>
              <ScoreBar label="People agree" tooltip={AGREE_TOOLTIP} pct={claim.agreePct} />
              <ScoreBar label="Well made" tooltip={WELL_CONSTRUCTED_TOOLTIP} pct={claim.wellConstructedPct} />
              <span className={styles.quiet}>
                {claim.raterCount} {claim.raterCount === 1 ? "rater" : "raters"}
              </span>
            </div>
            <div className={styles.plot} aria-hidden="true">
              <TwoAxisPlot dots={claim.scatter} variant="mini" />
            </div>
          </div>
        ) : (
          <p className={styles.quiet}>Nobody has rated this argument yet.</p>
        )}
        {claim.ownArguments.length > 0 && (
          <div className={styles.block}>
            <h5 className={styles.label}>What argues for and against it</h5>
            <OwnArguments args={claim.ownArguments} />
          </div>
        )}
        {!rating && (
          <div className={styles.block}>
            <h5 className={styles.label}>How much it does here</h5>
            {votes > 0 ? (
              row.strengthDistribution.map((d) => (
                <div key={d.value} className={styles.weight}>
                  <span className={styles.weightLabel}>{d.label}</span>
                  <span className={styles.track}>
                    <span className={styles.fill} style={{ width: `${d.pct ?? 0}%`, height: d.weight }} />
                  </span>
                  <span>{d.count}</span>
                </div>
              ))
            ) : (
              <p className={styles.quiet}>No votes yet.</p>
            )}
            <button type="button" className={styles.rate} onClick={onRate}>
              Rate how much it does
            </button>
          </div>
        )}
      </div>
      {rating && <RelationBand row={row} onMutated={onMutated} />}
    </>
  );
}
