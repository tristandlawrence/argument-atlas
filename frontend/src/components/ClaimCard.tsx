import Link from "next/link";
import { ArgumentMarks } from "./ArgumentMarks";
import { CardFaces } from "./CardFaces";
import { RaterMarks } from "./RaterMarks";
import { ResultsGate } from "./ResultsGate";
import { TwoAxisPlot } from "./TwoAxisPlot";
import { isCaseInteresting, isRatingInteresting, type CardClaim } from "@/lib/claimCards";
import { EVIDENCE_LABEL, QUADRANT_COPY, STRENGTH_LABEL, TYPE_LABEL } from "@/lib/copy";
import { quadrantOf, showTurnsOn } from "@/lib/types";
import styles from "./ClaimCard.module.css";

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/**
 * One claim as a card; the whole card is a link. A claim with arguments shows how its case is built. One that
 * argues inside something else says what it is for or against, since most claims have nothing beneath them.
 * On a phone it starts as a summary, and a swipe opens the rest.
 */
export function ClaimCard({ c }: { c: CardClaim }) {
  const quadrant = quadrantOf(c);
  const role = c.arguesIn[0];
  // Few claims have enough raters for a percentage to mean much, so say how many people that is.
  const agree = c.positions.filter((p) => p.agree >= 4).reduce((n, p) => n + p.count, 0);
  const people = `${c.raterCount} ${c.raterCount === 1 ? "person has" : "people have"} rated this`;

  const title = (
    <h3 className={styles.title}>
      <Link href={`/claim/${c.slug}`}>{c.title}</Link>
    </h3>
  );

  const summary = (
    <>
      {title}
      {c.raterCount === 0 ? (
        <p className={styles.words}>Not yet rated</p>
      ) : (
        <ResultsGate claimId={c.id} instead={<p className={styles.words}>{people}</p>}>
          <div data-quiet={!isRatingInteresting(c) || undefined} className={styles.graphic}>
            <div className={styles.figure}>
              <RaterMarks positions={c.positions} />
            </div>
            <p className={styles.words}>
              {agree} of {c.raterCount} agree
            </p>
          </div>
        </ResultsGate>
      )}
    </>
  );

  const detail = (
    <>
      <p className={styles.kind}>
        <span className={styles.type} data-type={c.type}>
          {c.isRoot ? "Debate" : TYPE_LABEL[c.type]}
          {c.type === "FACT" && `, ${EVIDENCE_LABEL[c.evidenceStrength].toLowerCase()}`}
        </span>
        {c.contestedAt ? <strong className={styles.contested}>Contested</strong> : <span>{sentence(c.tags[0] ?? "")}</span>}
      </p>
      {title}
      <p className={styles.about}>{c.oneLiner}</p>
      {showTurnsOn(c) && c.turnsOn && (
        <p className={styles.turnsOn}>
          <strong>Turns on</strong> {c.turnsOn.title}
        </p>
      )}
      <div className={styles.foot}>
        {role && (
          <p className={styles.role} data-relation={role.relation} data-strength={role.strength}>
            <strong>
              {STRENGTH_LABEL[role.strength]} {role.relation === "SUPPORTS" ? "for" : "against"}
            </strong>{" "}
            {role.title}
            {c.arguesIn.length > 1 && <span className={styles.more}> and {c.arguesIn.length - 1} more</span>}
          </p>
        )}
        {c.args.length > 0 && (
          <div data-quiet={!isCaseInteresting(c) || undefined} className={styles.graphic}>
            <div className={styles.figure}>
              <ArgumentMarks args={c.args} />
            </div>
            <p className={styles.words}>
              {c.supportsCount} {c.supportsCount === 1 ? "argument" : "arguments"} for, {c.contradictsCount} against
            </p>
          </div>
        )}
        {c.raterCount === 0 ? (
          <p className={styles.stats}>Not yet rated</p>
        ) : (
          <ResultsGate claimId={c.id} instead={<p className={styles.stats}>{people}</p>}>
            <div data-quiet={!isRatingInteresting(c) || undefined} className={styles.graphic}>
              <div className={styles.figure}>
                <TwoAxisPlot positions={c.positions} variant="card" />
              </div>
              <p className={styles.stats}>
                <span className={styles.words}>
                  {agree} of {c.raterCount} agree
                </span>
                <span className={styles.figure}>{people}</span>
                <span title={QUADRANT_COPY[quadrant]}>{sentence(quadrant)}</span>
              </p>
            </div>
          </ResultsGate>
        )}
      </div>
    </>
  );

  return (
    <article className={styles.card} data-debate={c.isRoot || undefined} data-stop="-1">
      <CardFaces summary={summary} detail={detail} />
    </article>
  );
}
