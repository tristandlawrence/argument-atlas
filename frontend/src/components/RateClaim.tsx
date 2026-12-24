"use client";

import { useState } from "react";
import { ResultsGate, ResultsNote } from "./ResultsGate";
import { SourceReader, type SourcePreview } from "./SourceReader";
import { TwoAxisPlot } from "./TwoAxisPlot";
import { voteClaim, voteVoice } from "@/lib/api";
import { IS_STATIC } from "@/lib/static";
import { quadrantOf, type Score, type Voice, type VoteStats } from "@/lib/types";
import styles from "./RateClaim.module.css";

const STANCE: Record<Voice["stance"], { label: string; color: string }> = {
  SUPPORTS: { label: "FOR", color: "var(--supports-ink)" },
  CONTRADICTS: { label: "AGAINST", color: "var(--contradicts-ink)" },
  MIXED: { label: "MIXED", color: "var(--accent-ink)" },
};

const AGREE = ["Strongly disagree", "Disagree", "In between", "Agree", "Strongly agree"];
const WELL_MADE = ["Very poorly", "Poorly", "In between", "Well", "Very well"];

export function RateClaim({
  claimId,
  claimTitle,
  votes,
  voices,
  onMutated,
  source,
  onCloseSource,
}: {
  claimId: string;
  claimTitle: string;
  votes: VoteStats;
  voices: Voice[];
  onMutated: () => void;
  source?: SourcePreview | null;
  onCloseSource?: () => void;
}) {
  const [agree, setAgree] = useState<Score | null>(null);
  const [well, setWell] = useState<Score | null>(null);

  async function set(nextAgree: Score | null, nextWell: Score | null) {
    setAgree(nextAgree);
    setWell(nextWell);
    if (nextAgree !== null && nextWell !== null) {
      await voteClaim(claimId, nextAgree, nextWell);
      onMutated();
    }
  }

  const controls = (
    <>
      {IS_STATIC && <p className={styles.off}>Rating is off on this read-only copy.</p>}
      <Scale question="Do you agree?" answers={AGREE} value={agree} onChange={(n) => set(n, well)} />
      <Scale question="Is it well made?" answers={WELL_MADE} value={well} onChange={(n) => set(agree, n)} />
    </>
  );

  return (
    <div className={styles.panel}>
      <div className={styles.grid}>
        <div>
          <h2 className={styles.heading}>Now rate the claim</h2>
          <p className={styles.restate}>&ldquo;{claimTitle}&rdquo;</p>
          <p className={styles.blurb}>
            Two independent signals. You can disagree with a claim and still judge it well made — that&rsquo;s the
            answer worth having.
          </p>
          {controls}
        </div>

        <div>
          <ResultsGate claimId={claimId} instead={<ResultsNote raters={votes.raterCount} className={styles.hidden} />}>
            <TwoAxisPlot positions={votes.positions} voices={voices} variant="full" compelling={quadrantOf(votes) === "COMPELLING"} />
            <div className={styles.statsRow}>
              <span>
                <strong>{votes.agreePct === null ? "—" : `${votes.agreePct}%`}</strong> agree
              </span>
              <span>
                <strong>{votes.wellConstructedPct === null ? "—" : `${votes.wellConstructedPct}%`}</strong> well made
              </span>
              <span>
                <strong>{votes.raterCount}</strong> raters
              </span>
            </div>
          </ResultsGate>
        </div>
      </div>

      <Voices voices={voices} onMutated={onMutated} source={source} onCloseSource={onCloseSource} />
      {source && !source.voiceId && onCloseSource && (
        <SourceReader source={source} ratingLabel="Rate this claim" onClose={onCloseSource}>
          {controls}
        </SourceReader>
      )}
    </div>
  );
}

/** One question, answered from 1 to 5. Buttons, not radios, because arrowing through radios would vote on the way. */
function Scale({ question, answers, value, onChange }: { question: string; answers: string[]; value: Score | null; onChange: (n: Score) => void }) {
  return (
    <div className={styles.scale} role="group" aria-label={question}>
      <div className={styles.signalLabel}>{question}</div>
      <div className={styles.steps}>
        {answers.map((answer, i) => (
          <button
            key={answer}
            type="button"
            disabled={IS_STATIC}
            aria-label={answer}
            title={answer}
            aria-pressed={value === i + 1}
            className={`${styles.choice} ${value === i + 1 ? styles.choiceActive : ""}`}
            onClick={() => onChange((i + 1) as Score)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className={styles.ends} aria-hidden="true">
        <span>{answers[0]}</span>
        <span>{answers[4]}</span>
      </div>
    </div>
  );
}

function Voices({ voices, onMutated, source, onCloseSource }: {
  voices: Voice[];
  onMutated: () => void;
  source?: SourcePreview | null;
  onCloseSource?: () => void;
}) {
  return (
    <div className={styles.voices}>
      <div className={styles.voicesHeader}>
        <h3 className={styles.voicesHeading}>Who argues this in public</h3>
        <span className={styles.voicesNote}>
          Voices are not evidence. Rate one and it appears on the chart as a ring.
        </span>
      </div>
      {voices.length === 0 ? (
        <p className={styles.voicesEmpty}>No voices attached yet. Add an op-ed, explainer, speech or submission from the edit panel.</p>
      ) : (
        <div className={styles.voiceList}>
          {voices.map((v) => (
            <VoiceRow key={v.id} voice={v} onMutated={onMutated} source={source?.voiceId === v.id ? source : null} onCloseSource={onCloseSource} />
          ))}
        </div>
      )}
    </div>
  );
}

function VoiceRow({ voice, onMutated, source, onCloseSource }: {
  voice: Voice;
  onMutated: () => void;
  source: SourcePreview | null;
  onCloseSource?: () => void;
}) {
  const [agree, setAgree] = useState<boolean | null>(null);
  const [well, setWell] = useState<boolean | null>(null);
  const stance = STANCE[voice.stance];

  async function set(nextAgree: boolean | null, nextWell: boolean | null) {
    setAgree(nextAgree);
    setWell(nextWell);
    if (nextAgree !== null && nextWell !== null) {
      await voteVoice(voice.id, nextAgree, nextWell);
      onMutated();
    }
  }

  const controls = (
    <div className={styles.voiceControls}>
      <span className={styles.voiceQuestion}>
        <span className={styles.voiceControlLabel}>Persuaded?</span>
        <button type="button" disabled={IS_STATIC} aria-label="Persuaded? Yes" aria-pressed={agree === true} className={`${styles.miniChoice} ${agree === true ? styles.choiceActive : ""}`} onClick={() => set(true, well)}>
          ▲
        </button>
        <button type="button" disabled={IS_STATIC} aria-label="Persuaded? No" aria-pressed={agree === false} className={`${styles.miniChoice} ${agree === false ? styles.choiceActive : ""}`} onClick={() => set(false, well)}>
          ▼
        </button>
      </span>
      <span className={styles.voiceQuestion}>
        <span className={styles.voiceControlLabel}>Well made?</span>
        <button type="button" disabled={IS_STATIC} aria-label="Well made? Yes" aria-pressed={well === true} className={`${styles.miniChoice} ${well === true ? styles.choiceActive : ""}`} onClick={() => set(agree, true)}>
          ▲
        </button>
        <button type="button" disabled={IS_STATIC} aria-label="Well made? No" aria-pressed={well === false} className={`${styles.miniChoice} ${well === false ? styles.choiceActive : ""}`} onClick={() => set(agree, false)}>
          ▼
        </button>
      </span>
    </div>
  );

  return (
    <div className={styles.voiceRow}>
      <span className={styles.voiceStance} style={{ color: stance.color }}>
        {stance.label}
      </span>
      <div className={styles.voiceMain}>
        <a href={voice.url} data-preview-voice={voice.id} target="_blank" rel="noopener noreferrer" className={styles.voiceTitle}>
          {voice.title}
        </a>
        <div className={styles.voiceMeta}>
          {voice.outlet}
          {voice.author ? ` · ${voice.author}` : ""} · {voice.kind}
          {voice.raterCount > 0
            ? ` · ${voice.agreePct}% persuaded · ${voice.wellConstructedPct}% well made · ${voice.raterCount} ${voice.raterCount === 1 ? "rater" : "raters"}`
            : " · not yet rated"}
        </div>
      </div>
      {controls}
      {source && onCloseSource && (
        <SourceReader source={source} ratingLabel="Rate this article" onClose={onCloseSource}>
          {IS_STATIC && <p className={styles.off}>Rating is off on this read-only copy.</p>}
          {controls}
        </SourceReader>
      )}
    </div>
  );
}
