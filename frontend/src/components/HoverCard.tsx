"use client";

import Link from "next/link";
import { Term } from "./Term";
import { ResultsGate, ResultsNote } from "./ResultsGate";
import { ScoreBar } from "./ScoreBar";
import { TwoAxisPlot } from "./TwoAxisPlot";
import { TypeBadge, EvidenceBadge } from "./ClassificationBadge";
import { challengeConnection, voteStrength } from "@/lib/api";
import { Markdown } from "./Markdown";
import { AGREE_TOOLTIP, WELL_CONSTRUCTED_TOOLTIP } from "@/lib/copy";
import { IS_STATIC } from "@/lib/static";
import { MIN_RATERS, type ChallengeKind, type ConnectionRow } from "@/lib/types";
import styles from "./HoverCard.module.css";

export function HoverCard({
  row,
  inline,
  onMutated,
}: {
  row: ConnectionRow;
  inline: boolean;
  onMutated: () => void;
}) {
  const claim = row.claimItself;

  return (
    <div className={inline ? styles.cardInline : styles.card}>
      <div className={styles.bandOne}>
        <div className={styles.bandLabel}>THE CLAIM ITSELF</div>
        <Markdown source={claim.body} className={styles.body} />
        <div className={styles.badgeRow}>
          <TypeBadge type={claim.type} />
          <EvidenceBadge evidenceStrength={claim.evidenceStrength} />
        </div>
        <ResultsGate claimId={claim.id} raters={claim.raterCount} instead={<ResultsNote raters={claim.raterCount} className={styles.hidden} />}>
          <div className={styles.scoreArea}>
            <div className={styles.scoreCol}>
              <ScoreBar label="People agree" tooltip={AGREE_TOOLTIP} pct={claim.agreePct} />
              <ScoreBar label="Well made" tooltip={WELL_CONSTRUCTED_TOOLTIP} pct={claim.wellConstructedPct} />
              <span className={styles.raterCount}>{claim.raterCount} RATERS</span>
            </div>
            {!inline && (
              <div style={{ width: 96, flexShrink: 0 }}>
                <TwoAxisPlot positions={claim.positions} variant="mini" />
              </div>
            )}
          </div>
        </ResultsGate>

        {/* On a phone the card opens in the page, so it keeps to what the vote needs; the rest is one tap away. */}
        {!inline && claim.ownArguments.length > 0 && (
          <div className={styles.ownArgs}>
            <div className={styles.ownArgsLabel}>WHAT ARGUES FOR AND AGAINST IT</div>
            <OwnArguments args={claim.ownArguments} />
          </div>
        )}
        <Link href={`/claim/${claim.slug}`} className={styles.readMore}>
          Read and rate this claim on its own page →
        </Link>
      </div>

      <RelationBand row={row} onMutated={onMutated} />
    </div>
  );
}

/** What argues for and against the claim, one line each. */
export function OwnArguments({ args }: { args: ConnectionRow["claimItself"]["ownArguments"] }) {
  return (
    <>
      {args.map((arg, i) => (
        <div className={styles.ownArgRow} key={i}>
          <span style={{ width: 20, flexShrink: 0, display: "flex", alignItems: "center" }}>
            <span
              style={{
                width: "100%",
                height: arg.weight,
                opacity: arg.opacity,
                background: arg.relation === "SUPPORTS" ? "var(--supports)" : "var(--contradicts)",
              }}
            />
          </span>
          <span
            className={styles.ownArgLabel}
            style={{ color: arg.relation === "SUPPORTS" ? "var(--supports-ink)" : "var(--contradicts-ink)" }}
          >
            {arg.label}
          </span>
          <span className={styles.ownArgText}>{arg.text}</span>
        </div>
      ))}
    </>
  );
}

/** How much the claim does for its parent: the strength votes, and the controls to cast one. */
export function RelationBand({ row, onMutated }: { row: ConnectionRow; onMutated: () => void }) {
  async function cast(value: "DECISIVE" | "RELEVANT" | "TANGENTIAL") {
    await voteStrength(row.connectionId, value);
    onMutated();
  }

  async function challenge(kind: ChallengeKind) {
    await challengeConnection(row.connectionId, kind);
    onMutated();
  }

  return (
    <div className={styles.bandTwo}>
      <div className={styles.bandTwoHeader}>
        <span
          className={styles.relationSentence}
          style={{ color: row.relation === "SUPPORTS" ? "var(--supports-ink)" : "var(--contradicts-ink)" }}
        >
          {row.relationSentence}
        </span>
        <span className={styles.howStrongly}>
          {row.contentious && (
            <span className={styles.cruxTag} title={row.contentious.reviewDue ? "Marked as where the debate turns; due for review" : "Where the debate currently turns"}>
              {row.contentious.reviewDue ? "CONTENTIOUS? · REVIEW" : `CONTENTIOUS · ${row.contentious.label}`}
            </span>
          )}
          RATE HOW IT RELATES
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {row.strengthDistribution.map((d) => (
          <div className={styles.distRow} key={d.value}>
            <Term
              tooltip={row.strengthDefinitions[d.value.toLowerCase() as "decisive" | "relevant" | "tangential"]}
              placement="above"
              className={styles.distLabel}
            >
              {d.label}
            </Term>
            <div className={styles.distTrack}>
              <div
                style={{
                  width: `${d.pct ?? 0}%`,
                  height: d.weight,
                  background: row.relation === "SUPPORTS" ? "var(--supports)" : "var(--contradicts)",
                }}
              />
            </div>
            <span className={styles.distCount}>{d.count ?? "–"}</span>
            <button type="button" className={styles.voteButton} disabled={IS_STATIC} onClick={() => cast(d.value)}>
              Vote
            </button>
          </div>
        ))}
      </div>
      {row.strengthRaterCount > 0 && row.strengthRaterCount < MIN_RATERS && (
        <p className={styles.off}>
          {row.strengthRaterCount} {row.strengthRaterCount === 1 ? "person has" : "people have"} voted. Counts show once {MIN_RATERS} have.
        </p>
      )}
      {IS_STATIC && <p className={styles.off}>Voting is off on this read-only copy.</p>}
      <div className={styles.challengeRow}>
        <span className={styles.challengeLabel}>Or say it is misplaced:</span>
        <button type="button" className={styles.challengeButton} disabled={IS_STATIC} onClick={() => challenge("NOT_RELEVANT")}>
          Doesn&rsquo;t belong here{row.challenges.notRelevant ? ` · ${row.challenges.notRelevant}` : ""}
        </button>
        <button type="button" className={styles.challengeButton} disabled={IS_STATIC} onClick={() => challenge("WRONG_DIRECTION")}>
          Points the other way{row.challenges.wrongDirection ? ` · ${row.challenges.wrongDirection}` : ""}
        </button>
      </div>
    </div>
  );
}
