"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useDepth } from "@/lib/depth";
import { useIsNarrow } from "@/lib/useIsNarrow";
import styles from "./ClaimCard.module.css";

/** A card's two versions of itself on a phone. Their heights are measured, and the stylesheet moves between them. */
export function CardFaces({ summary, detail }: { summary: ReactNode; detail: ReactNode }) {
  const narrow = useIsNarrow();
  const depth = useDepth();
  const small = useRef<HTMLDivElement>(null);
  const big = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!narrow) return;
    const [summaryFace, detailFace] = [small.current!, big.current!];
    const card = summaryFace.parentElement!;
    const measure = () => {
      // Leaving the page resizes both to nothing on the way out.
      if (!card.isConnected) return;
      card.style.setProperty("--small", String(summaryFace.offsetHeight));
      card.style.setProperty("--big", String(detailFace.offsetHeight));
      card.dataset.measured = "";
    };
    const observer = new ResizeObserver(measure);
    observer.observe(summaryFace);
    observer.observe(detailFace);
    return () => {
      observer.disconnect();
      delete card.dataset.measured;
    };
  }, [narrow]);

  return (
    <>
      <div className={styles.small} ref={small} inert={narrow && depth === "detail"}>
        {summary}
      </div>
      <div className={styles.big} ref={big} inert={narrow && depth === "summary"}>
        {detail}
      </div>
    </>
  );
}
