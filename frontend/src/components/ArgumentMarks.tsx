"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { ResultsGate } from "./ResultsGate";
import type { CardArgument } from "@/lib/claimCards";
import { ratingTag, STRENGTH_LABEL } from "@/lib/copy";
import type { ConnectionRelation, ConnectionStrength } from "@/lib/types";
import styles from "./Marks.module.css";

const ORDER: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];
const HEIGHT: Record<ConnectionStrength, number> = { DECISIVE: 32, RELEVANT: 22, TANGENTIAL: 13 };

const count = (n: number) => `${n} ${n === 1 ? "argument" : "arguments"}`;
const roleOf = (a: CardArgument) => `${STRENGTH_LABEL[a.strength]} argument ${a.relation === "SUPPORTS" ? "for" : "against"}`;

type Shown = { arg: CardArgument; at: DOMRect };

/**
 * A claim's case at a glance: one small page per argument, for on the left of the line and against on the right,
 * taller for stronger, strongest nearest the line. It is not a score, so nothing is summed. Each page links to the
 * claim it stands for, and pointing at it shows that claim.
 */
export function ArgumentMarks({ args, small }: { args: CardArgument[]; /** Pages only, without the counts. */ small?: boolean }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const previewId = useId();

  // The preview is placed against the window, so scrolling would leave it behind.
  useEffect(() => {
    if (!shown) return;
    const hide = () => setShown(null);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", hide, { capture: true });
  }, [shown]);

  const side = (relation: ConnectionRelation) =>
    args.filter((a) => a.relation === relation).sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength));
  const supports = side("SUPPORTS");
  const contradicts = side("CONTRADICTS");

  const pages = (list: CardArgument[]) =>
    list.map((arg) => {
      const show = (e: { currentTarget: HTMLElement }) => setShown({ arg, at: e.currentTarget.getBoundingClientRect() });
      const hide = () => setShown(null);
      return (
        <Link
          key={arg.claim.id}
          href={`/claim/${arg.claim.slug}`}
          className={styles.page}
          aria-label={`${roleOf(arg)}: ${arg.claim.title}`}
          aria-describedby={shown?.arg === arg ? previewId : undefined}
          // The opened card has the same links, so a keyboard need not step through every page on every card.
          tabIndex={small ? -1 : undefined}
          onMouseEnter={show}
          onMouseLeave={hide}
          onFocus={show}
          onBlur={hide}
        >
          <Page strength={arg.strength} />
        </Link>
      );
    });

  return (
    <div className={`${styles.wrap} ${small ? styles.small : ""}`}>
      <span className={`${styles.side} ${styles.left} ${styles.supports}`}>{pages(supports)}</span>
      <span className={styles.line} />
      <span className={`${styles.side} ${styles.contradicts}`}>{pages(contradicts)}</span>
      {!small && (
        <>
          <span className={`${styles.label} ${styles.left} ${styles.supportsInk}`}>{count(supports.length)} for</span>
          <span className={`${styles.label} ${styles.contradictsInk}`}>{count(contradicts.length)} against</span>
        </>
      )}
      {shown && createPortal(<Preview {...shown} id={previewId} />, document.body)}
    </div>
  );
}

const PREVIEW_WIDTH = 300;
const EDGE = 12;
const ROOM = 240;

/** The claim behind one page. On the body, because lists of cards clip whatever sticks out of them. */
function Preview({ arg, at, id }: Shown & { id: string }) {
  const { claim, relation } = arg;
  const tag = ratingTag(claim);
  const left = Math.max(EDGE, Math.min(at.left + at.width / 2 - PREVIEW_WIDTH / 2, document.documentElement.clientWidth - PREVIEW_WIDTH - EDGE));
  // Below if it fits, so the claim being argued about stays in view.
  const place = window.innerHeight - at.bottom > ROOM ? { top: at.bottom + 8 } : { bottom: window.innerHeight - at.top + 8 };

  return (
    <div id={id} role="tooltip" className={styles.preview} data-relation={relation} style={{ left, width: PREVIEW_WIDTH, ...place }}>
      <strong className={relation === "SUPPORTS" ? styles.supportsInk : styles.contradictsInk}>{roleOf(arg)}</strong>
      <p className={styles.previewTitle}>{claim.title}</p>
      <p>{claim.oneLiner}</p>
      {claim.raterCount > 0 && (
        <ResultsGate claimId={claim.id} raters={claim.raterCount} instead={null}>
          <p>
            <strong>{tag.label}</strong>, {claim.raterCount} rated
          </p>
        </ResultsGate>
      )}
    </div>
  );
}

function Page({ strength }: { strength: ConnectionStrength }) {
  const h = HEIGHT[strength];
  const lines = Array.from({ length: Math.floor((h - 7) / 4) }, (_, i) => `M3 ${8.5 + i * 4}H10`).join("");
  return (
    <svg width="13" height={h} viewBox={`0 0 13 ${h}`} aria-hidden="true">
      <path d={`M0 0H8.5L13 4.5V${h}H0Z`} fill="currentColor" />
      <path d={`M8.5 0V4.5H13${lines}`} className={styles.print} />
    </svg>
  );
}
