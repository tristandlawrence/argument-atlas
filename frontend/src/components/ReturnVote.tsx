"use client";

import { useEffect, useState } from "react";
import { ArticleVote } from "./ArticleVote";
import styles from "./ReturnVote.module.css";

export type OpenedArticle = { voiceId: string; url: string; title: string };

/**
 * For publishers that can't be shown in our reader: the article opens in a new tab, and the same three questions wait
 * here until its reader comes back to this one.
 */
export function ReturnVote({ article, onDone, onRated }: { article: OpenedArticle; onDone: () => void; onRated?: () => void }) {
  const [back, setBack] = useState(false);

  useEffect(() => {
    let away = document.hidden;
    const leave = () => {
      away = true;
    };
    const arrive = () => {
      if (away && !document.hidden) setBack(true);
    };
    const change = () => (document.hidden ? leave() : arrive());
    document.addEventListener("visibilitychange", change);
    // A new window beside this one never hides it.
    window.addEventListener("blur", leave);
    window.addEventListener("focus", arrive);
    return () => {
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", arrive);
    };
  }, []);

  if (!back) return null;
  return (
    <section className={styles.bar} aria-label="Rate the article you opened">
      <div className={styles.top}>
        <p className={styles.title}>
          You opened <strong>{article.title}</strong>
        </p>
        <button type="button" className={styles.close} onClick={onDone}>
          Close
        </button>
      </div>
      <ArticleVote voiceId={article.voiceId} url={article.url} onRated={onRated} />
    </section>
  );
}
