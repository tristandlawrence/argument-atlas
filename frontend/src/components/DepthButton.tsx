"use client";

import { setDepth, useDepth } from "@/lib/depth";
import styles from "./DepthButton.module.css";

/** Does what a swipe on the cards does, for anyone who can't swipe or hasn't found it. Phones only. */
export function DepthButton() {
  const detail = useDepth() === "detail";
  return (
    <button type="button" className={styles.button} onClick={() => setDepth(detail ? "summary" : "detail")}>
      {detail ? "← Summary" : "Detail →"}
    </button>
  );
}
