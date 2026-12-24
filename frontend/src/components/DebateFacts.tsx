import Link from "next/link";
import { GroupName } from "./GroupName";
import { day, STAGE_COPY, STANCE_WORD, STATUS_LABEL } from "@/lib/copy";
import type { ClaimDetail, GroupPosition, Stage, VoiceStance, Way } from "@/lib/types";
import styles from "./DebateFacts.module.css";

/** Where a debate is in its life, and when its editors next check it. */
export function DebateStage({ stage }: { stage: Stage }) {
  const { label, meaning } = STAGE_COPY[stage.stage];
  return (
    <p className={styles.stage}>
      <strong title={meaning}>{label}.</strong> {stage.note}{" "}
      {stage.reviewOn && <span>{stage.reviewDue ? `Due for a check since ${day(stage.reviewOn)}.` : `We check this again on ${day(stage.reviewOn)}.`}</span>}
    </p>
  );
}

const facts = (w: Way) => [w.status && STATUS_LABEL[w.status], w.proposedOn && day(w.proposedOn)].filter(Boolean).join(", ");

/** On one version of a proposal: whose it is, and the general proposal it belongs to. */
export function WayOf({ way }: { way: Way }) {
  return (
    <p className={styles.stage}>
      <strong>One version</strong> of <Link href={`/claim/${way.slug}`}>{way.title}</Link>
      {way.proposedBy && (
        <>
          , by the <GroupName group={way.proposedBy} link />
        </>
      )}
      {facts(way) && ` (${facts(way)})`}
    </p>
  );
}

/** On a general proposal: each version of it, to be argued and rated on its own page. In alphabetical order, so that none is put first. */
export function Ways({ ways }: { ways: ClaimDetail["ways"] }) {
  return (
    <>
      <p className={styles.note}>You can agree with the claim above and still disagree with every version of it. Each has its own arguments and its own rating.</p>
      <ul className={styles.ways}>
        {ways.map((w) => (
          <li key={w.slug} className={styles.way}>
            <p className={styles.holder}>{w.proposedBy && <GroupName group={w.proposedBy} link />}</p>
            <p className={styles.target}>{w.target}</p>
            <Link href={`/claim/${w.slug}`} className={styles.wayTitle}>
              {w.title}
            </Link>
            <p className={styles.small}>
              {[facts(w), `${w.supportsCount} for`, `${w.contradictsCount} against`, `${w.raterCount} raters`].filter(Boolean).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

const SIDES: { stance: VoiceStance; className: string }[] = [
  { stance: "SUPPORTS", className: styles.for },
  { stance: "MIXED", className: styles.mixed },
  { stance: "CONTRADICTS", className: styles.against },
];

/** What parties, councils and other groups have said, each with a date and a source. */
export function GroupPositions({ positions }: { positions: GroupPosition[] }) {
  return (
    <>
      <p className={styles.note}>What each group has said, with where and when. These are not ratings and do not change any score. <Link href="/groups">Compare the parties across every debate</Link>.</p>
      <div className={styles.sides}>
        {SIDES.map(({ stance, className }) => {
          const here = positions.filter((p) => p.stance === stance);
          if (here.length === 0) return null;
          return (
            <section key={stance}>
              <h3 className={`${styles.side} ${className}`}>{STANCE_WORD[stance]}</h3>
              <ul className={styles.positions}>
                {here.map((p) => (
                  <li key={p.id}>
                    <p className={styles.holder}>
                      <GroupName group={p.group} link /> <small>{p.group.kind}</small>
                    </p>
                    <p>{p.summary}</p>
                    <p className={styles.small}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer">
                        {p.sourceTitle}
                      </a>
                      {p.asOf ? `, ${day(p.asOf)}` : ", no exact date given"}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
