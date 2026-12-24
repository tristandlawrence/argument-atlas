"use client";

import { useState } from "react";
import { ConnectionRowList } from "./ConnectionRowList";
import { STRENGTH_LABEL, STRENGTH_ROW_COPY } from "@/lib/copy";
import type { ConnectionRow, ConnectionStrength } from "@/lib/types";
import styles from "./WeighingSheet.module.css";

const STRENGTHS: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];
type Side = "supports" | "contradicts";

/**
 * A claim's arguments weighed against each other: one row per strength, with
 * supports and contradicts side by side, so a side with nothing decisive shows
 * as a gap. On phones the two sides become tabs. Both stay in the document;
 * CSS hides the unselected one, so the server render needs no viewport.
 */
export function WeighingSheet({
  supports,
  contradicts,
  onMutated,
}: {
  supports: ConnectionRow[];
  contradicts: ConnectionRow[];
  onMutated: () => void;
}) {
  const [side, setSide] = useState<Side>(supports.length === 0 && contradicts.length > 0 ? "contradicts" : "supports");
  const sides: { key: Side; heading: string; tab: string; word: string; rows: ConnectionRow[] }[] = [
    { key: "supports", heading: "What supports it", tab: "Supports", word: "supporting", rows: supports },
    { key: "contradicts", heading: "What contradicts it", tab: "Contradicts", word: "contradicting", rows: contradicts },
  ];

  if (supports.length + contradicts.length === 0) {
    return (
      <section className={styles.none}>
        <h2 className={styles.noneHeading}>Arguments</h2>
        <p>Nobody has argued for or against this claim yet.</p>
      </section>
    );
  }

  const tiers = STRENGTHS.filter((s) => [...supports, ...contradicts].some((r) => r.statedStrength === s));

  return (
    <section className={styles.sheet} data-side={side} aria-label="Arguments for and against">
      <div className={styles.headings}>
        {sides.map((s) => (
          <h2 key={s.key} className={styles.heading} data-of={s.key}>
            {s.heading} <span className={styles.count}>({s.rows.length})</span>
          </h2>
        ))}
      </div>
      <div className={styles.tabs} role="group" aria-label="Show arguments that">
        {sides.map((s) => (
          <button key={s.key} type="button" className={styles.tab} data-of={s.key} aria-pressed={side === s.key} onClick={() => setSide(s.key)}>
            {s.tab} ({s.rows.length})
          </button>
        ))}
      </div>
      <p className={styles.hint}>Hover or tap an argument to rate how much it does for this claim. Open it to rate the argument itself.</p>
      {tiers.map((strength) => (
        <div key={strength} className={styles.tier}>
          <h3 className={styles.tierHeading}>
            {STRENGTH_LABEL[strength]}
            <span className={styles.tierCopy}>{STRENGTH_ROW_COPY[strength]}</span>
          </h3>
          {sides.map((s) => {
            const rows = s.rows.filter((r) => r.statedStrength === strength);
            return (
              <div key={s.key} className={styles.cell} data-of={s.key}>
                {rows.length > 0 ? (
                  <ConnectionRowList rows={rows} direction="downward" variant="sheet" align={s.key === "supports" ? "left" : "right"} onMutated={onMutated} />
                ) : (
                  <p className={styles.gap}>
                    No {STRENGTH_LABEL[strength].toLowerCase()} {s.word} argument yet.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}
