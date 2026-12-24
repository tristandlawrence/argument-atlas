"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useDepth } from "@/lib/depth";
import { useIsNarrow } from "@/lib/useIsNarrow";
import styles from "./ClaimCard.module.css";

/**
 * A claim card's parts and how they open. On a desktop `glance` sits under the heading until the reader asks for
 * more, and `more` takes its place. On a phone `more` waits off to the right of the heading with its edge showing,
 * and a swipe brings it in underneath. Heights are measured, so the stylesheet can follow a finger between the two.
 */
export function CardFaces({ debate, heading, glance, more }: { debate: boolean; heading: ReactNode; glance: ReactNode; more: ReactNode }) {
  const narrow = useIsNarrow();
  const depth = useDepth();
  const [open, setOpen] = useState(false);
  const moreId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!narrow) return;
    const [card, head, rest] = [cardRef.current!, headRef.current!, moreRef.current!];
    const measure = () => {
      // Leaving the page resizes both to nothing on the way out.
      if (!card.isConnected) return;
      card.style.setProperty("--head", String(head.offsetHeight));
      card.style.setProperty("--more", String(rest.offsetHeight));
      card.dataset.measured = "";
    };
    const observer = new ResizeObserver(measure);
    observer.observe(head);
    observer.observe(rest);
    return () => {
      observer.disconnect();
      delete card.dataset.measured;
    };
  }, [narrow]);

  return (
    <article ref={cardRef} className={styles.card} data-debate={debate || undefined} data-open={open || undefined} data-stop="-1">
      <div className={styles.heading} ref={headRef}>
        {heading}
      </div>
      <div className={styles.glance}>{glance}</div>
      <div className={styles.moreFace} id={moreId} ref={moreRef} inert={narrow && depth === "summary"}>
        {more}
      </div>
      <button type="button" className={styles.expand} aria-expanded={open} aria-controls={moreId} onClick={() => setOpen(!open)}>
        {open ? "Less" : "More"}
        <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </article>
  );
}
