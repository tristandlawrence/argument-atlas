"use client";

import { useState } from "react";
import { voteVoice } from "@/lib/api";
import { noteAnswers, UNANSWERED, useMyArticles, type ArticleAnswers } from "@/lib/myArticles";
import { IS_STATIC } from "@/lib/static";
import styles from "./ArticleVote.module.css";

const QUESTIONS: { key: keyof ArticleAnswers; label: string }[] = [
  { key: "agree", label: "Persuaded?" },
  { key: "well", label: "Well made?" },
  { key: "fresh", label: "New argument?" },
];

/** Three yes or no questions about an article. The first two make a rating and the third is optional. */
export function ArticleVote({ voiceId, url, onRated }: { voiceId: string; url: string; onRated?: () => void }) {
  const answers = useMyArticles()[url] ?? UNANSWERED;
  const [failed, setFailed] = useState(false);

  async function answer(key: keyof ArticleAnswers, yes: boolean) {
    const next = { ...answers, [key]: yes };
    noteAnswers(url, next);
    if (next.agree === null || next.well === null) return;
    try {
      await voteVoice(voiceId, next.agree, next.well, next.fresh);
      setFailed(false);
      onRated?.();
    } catch {
      setFailed(true);
    }
  }

  const rated = answers.agree !== null && answers.well !== null;
  return (
    <div className={styles.vote}>
      {QUESTIONS.map(({ key, label }) => (
        <span key={key} className={styles.question} role="group" aria-label={label}>
          <span className={styles.label}>{label}</span>
          {[true, false].map((yes) => (
            <button
              key={String(yes)}
              type="button"
              disabled={IS_STATIC}
              aria-label={`${label} ${yes ? "Yes" : "No"}`}
              aria-pressed={answers[key] === yes}
              className={styles.choice}
              onClick={() => answer(key, yes)}
            >
              {yes ? "Yes" : "No"}
            </button>
          ))}
        </span>
      ))}
      <span className={styles.outcome} role="status">
        {IS_STATIC ? "Rating is off on this read-only copy." : failed ? "That didn’t save. Try again." : rated ? "Saved." : ""}
      </span>
    </div>
  );
}
