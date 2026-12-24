"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StrengthBar } from "./StrengthBar";
import { CONTENTIOUS_REVIEW_TOOLTIP, CONTENTIOUS_TOOLTIP, STRENGTH_LABEL, TYPE_LABEL } from "@/lib/copy";
import { HoverCard } from "./HoverCard";
import { useIsNarrow } from "@/lib/useIsNarrow";
import type { ConnectionRow } from "@/lib/types";
import styles from "./ConnectionRowList.module.css";

export function ConnectionRowList({
  rows,
  direction,
  align = "left",
  variant = "row",
  onMutated,
}: {
  rows: ConnectionRow[];
  direction: "upward" | "downward";
  align?: "left" | "right";
  /** "sheet": cards under a strength heading, with the strength as the thickness of the top edge. */
  variant?: "row" | "sheet";
  onMutated: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [placement, setPlacement] = useState<"above" | "below">("below");
  const [maxHeight, setMaxHeight] = useState(520);
  const isNarrow = useIsNarrow();
  const router = useRouter();

  // Open on the side with more room, and never taller than that room, so the
  // card is always fully reachable (the compact title bar takes the top 48px).
  function openRow(el: HTMLElement, id: string) {
    const rect = el.getBoundingClientRect();
    const spaceAbove = rect.top - 48 - 12;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const below = spaceBelow >= spaceAbove;
    setPlacement(below ? "below" : "above");
    setMaxHeight(Math.max(240, Math.min(720, below ? spaceBelow : spaceAbove)));
    setOpenId(id);
  }

  return (
    <div className={styles.list} onMouseLeave={isNarrow ? undefined : () => setOpenId(null)}>
      {rows.map((row) => {
        const isOpen = openId === row.connectionId;
        return (
          <div
            key={row.connectionId}
            className={styles.rowWrap}
            onMouseEnter={isNarrow ? undefined : (e) => openRow(e.currentTarget, row.connectionId)}
            onBlur={(e) => {
              // Taps blur as the page scrolls or a tooltip closes; inline cards close on a second tap instead.
              if (isNarrow) return;
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenId(null);
            }}
          >
            <button
              type="button"
              className={variant === "sheet" ? styles.sheetRow : styles.row}
              style={
                variant === "sheet"
                  ? { borderTopWidth: row.weight, borderTopColor: row.relation === "SUPPORTS" ? "var(--supports)" : "var(--contradicts)" }
                  : undefined
              }
              aria-expanded={isNarrow ? isOpen : undefined}
              onFocus={isNarrow ? undefined : (e) => openRow(e.currentTarget, row.connectionId)}
              onClick={(e) => {
                // Hover previews; click goes to the claim. On touch the first tap
                // opens the inline card (which carries the link) instead.
                if (isNarrow) {
                  if (isOpen) setOpenId(null);
                  else openRow(e.currentTarget, row.connectionId);
                } else {
                  router.push(`/claim/${row.otherClaim.slug}`);
                }
              }}
              title={isNarrow ? undefined : "Open this claim"}
            >
              {variant === "sheet" ? (
                <>
                  <span className={styles.sheetTitle}>{row.otherClaim.title}</span>
                  <span className={styles.sheetMeta}>
                    {TYPE_LABEL[row.claimItself.type]}
                    <RowMarks row={row} />
                  </span>
                </>
              ) : direction === "upward" ? (
                <>
                  <span
                    className={styles.relationTag}
                    style={{
                      color: row.relation === "SUPPORTS" ? "var(--supports-ink)" : "var(--contradicts-ink)",
                      background: row.relation === "SUPPORTS" ? "var(--supports-wash)" : "var(--contradicts-wash)",
                    }}
                  >
                    {row.relation}
                  </span>
                  <div className={styles.claimTextCol}>
                    <div className={styles.claimText}>
                      {row.otherClaim.title}
                      <RowMarks row={row} />
                    </div>
                    <div className={styles.contextLine}>{[STRENGTH_LABEL[row.statedStrength].toUpperCase(), row.contextLabel].filter(Boolean).join(" · ")}</div>
                  </div>
                  <StrengthBar relation={row.relation} weight={row.weight} opacity={row.opacity} />
                </>
              ) : (
                <>
                  <StrengthBar relation={row.relation} weight={row.weight} opacity={row.opacity} />
                  <span className={styles.claimText}>
                    {row.otherClaim.title}
                    <RowMarks row={row} />
                  </span>
                </>
              )}
            </button>
            {isOpen &&
              (isNarrow ? (
                <div className={styles.inlineCard}>
                  <HoverCard row={row} inline onMutated={onMutated} />
                </div>
              ) : (
                <div
                  className={`${styles.floating} ${placement === "below" ? styles.floatingBelow : styles.floatingAbove} ${align === "left" ? styles.alignLeft : styles.alignRight}`}
                  style={{ maxHeight }}
                >
                  <HoverCard row={row} inline={false} onMutated={onMutated} />
                </div>
              ))}
          </div>
        );
      })}
    </div>
  );
}

export function RowMarks({ row }: { row: ConnectionRow }) {
  if (!row.contentious && row.challenges.total === 0) return null;
  return (
    <>
      {row.contentious && (
        <span
          className={row.contentious.reviewDue ? styles.contentiousReview : styles.contentiousTag}
          title={row.contentious.reviewDue ? CONTENTIOUS_REVIEW_TOOLTIP : CONTENTIOUS_TOOLTIP}
        >
          {row.contentious.reviewDue ? `CONTENTIOUS? · REVIEW` : `CONTENTIOUS · ${row.contentious.label}`}
        </span>
      )}
      {row.challenges.total > 0 && (
        <span
          className={styles.challengeTag}
          title={
            row.challenges.notRelevant === null
              ? "People who say it doesn't belong here or points the other way"
              : `${row.challenges.notRelevant} say it doesn't belong here, ${row.challenges.wrongDirection} say it points the other way`
          }
        >
          {row.challenges.total} CHALLENGED
        </span>
      )}
    </>
  );
}
