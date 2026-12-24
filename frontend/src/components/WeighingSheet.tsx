"use client";

import { useMemo } from "react";
import { ConnectionRowList } from "./ConnectionRowList";
import { PhoneSheet, type SheetSide } from "./PhoneSheet";
import { STRENGTH_LABEL, STRENGTH_ROW_COPY } from "@/lib/copy";
import type { ConnectionRow, ConnectionStrength } from "@/lib/types";
import styles from "./WeighingSheet.module.css";

const STRENGTHS: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];

/**
 * A claim's arguments weighed against each other: one row per strength, with
 * supports and contradicts side by side, so a side with nothing decisive shows
 * as a gap. Phones get their own layout of the same rows (PhoneSheet). Both are
 * in the document and CSS shows one, so the server render needs no viewport.
 */
export function WeighingSheet({ supports, contradicts, onMutated }: { supports: ConnectionRow[]; contradicts: ConnectionRow[]; onMutated: () => void }) {
  const sides = useMemo<(SheetSide & { heading: string; word: string })[]>(
    () => [
      { key: "supports", heading: "What supports it", word: "supporting", rows: supports },
      { key: "contradicts", heading: "What contradicts it", word: "contradicting", rows: contradicts },
    ],
    [supports, contradicts],
  );
  // A strength neither side uses is left out.
  const tiers = useMemo(() => STRENGTHS.filter((s) => [...supports, ...contradicts].some((r) => r.statedStrength === s)), [supports, contradicts]);

  if (supports.length + contradicts.length === 0) {
    return (
      <section className={styles.none}>
        <h2 className={styles.noneHeading}>Arguments</h2>
        <p>Nobody has argued for or against this claim yet.</p>
      </section>
    );
  }

  return (
    <section className={styles.sheet} aria-label="Arguments for and against">
      <PhoneSheet sides={sides} tiers={tiers} onMutated={onMutated} />
      <div className={styles.wide}>
        <div className={styles.headings}>
          {sides.map((s) => (
            <h2 key={s.key} className={styles.heading} data-of={s.key}>
              {s.heading} <span className={styles.count}>({s.rows.length})</span>
            </h2>
          ))}
        </div>
        <p className={styles.hint}>Hover over an argument to rate how much it does for this claim. Open it to rate the argument itself.</p>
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
      </div>
    </section>
  );
}
