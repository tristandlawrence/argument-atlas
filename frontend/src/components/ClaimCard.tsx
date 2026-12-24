import Link from "next/link";
import { ArgumentMarks } from "./ArgumentMarks";
import { CardFaces } from "./CardFaces";
import { RaterMarks } from "./RaterMarks";
import { ResultsGate } from "./ResultsGate";
import { Term } from "./Term";
import { TwoAxisPlot } from "./TwoAxisPlot";
import { isCaseInteresting, isRatingInteresting, type CardClaim } from "@/lib/claimCards";
import { EVIDENCE_LABEL, ratedBy, ratingTag, STRENGTH_LABEL, TYPE_LABEL } from "@/lib/copy";
import { MIN_RATERS, showTurnsOn } from "@/lib/types";
import styles from "./ClaimCard.module.css";

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/**
 * One claim as a card; the whole card is a link. At first it is a heading and, on a desktop, two small unlabelled
 * graphics. Opened, it says what the claim turns on or argues for, and labels and explains the graphics.
 */
export function ClaimCard({ c }: { c: CardClaim }) {
  const role = c.arguesIn[0];
  const tag = ratingTag(c);
  // Few claims have enough raters for a percentage to mean much, so say how many people that is.
  const agree = c.positions.filter((p) => p.agree >= 4).reduce((n, p) => n + p.count, 0);
  const people = `${ratedBy(c.raterCount)}${c.raterCount < MIN_RATERS ? `, results show at ${MIN_RATERS}` : ""}`;
  const quietCase = !isCaseInteresting(c) || undefined;
  const quietRating = !isRatingInteresting(c) || undefined;

  const heading = (
    <>
      <p className={styles.kind}>
        <span className={styles.type} data-type={c.type}>
          {c.isRoot ? "Debate" : TYPE_LABEL[c.type]}
          {c.type === "FACT" && `, ${EVIDENCE_LABEL[c.evidenceStrength].toLowerCase()}`}
        </span>
        {c.contestedAt ? <strong className={styles.contested}>Contested</strong> : <span>{sentence(c.tags[0] ?? "")}</span>}
      </p>
      <h3 className={styles.title}>
        <Link href={`/claim/${c.slug}`}>{c.title}</Link>
      </h3>
    </>
  );

  const glance = (
    <>
      <div className={styles.figures}>
        {c.args.length > 0 && (
          <div data-quiet={quietCase} className={styles.graphic}>
            <div className={styles.figure}>
              <ArgumentMarks args={c.args} small />
            </div>
          </div>
        )}
        {c.raterCount > 0 && (
          <ResultsGate claimId={c.id} raters={c.raterCount} instead={null}>
            <div data-quiet={quietRating} className={`${styles.graphic} ${styles.dots}`}>
              <div className={styles.figure}>
                <TwoAxisPlot positions={c.positions} variant="mini" />
              </div>
            </div>
          </ResultsGate>
        )}
      </div>
      <p className={styles.stats}>
        {c.raterCount === 0 ? (
          "Not yet rated"
        ) : (
          <ResultsGate claimId={c.id} raters={c.raterCount} instead={people}>
            <Term tooltip={tag.meaning} placement="above" className={styles.tag}>
              {tag.label}
            </Term>
            <span>{c.raterCount} rated</span>
          </ResultsGate>
        )}
      </p>
    </>
  );

  const more = (
    <>
      <p className={styles.about}>{c.oneLiner}</p>
      {showTurnsOn(c) && c.turnsOn && (
        <p className={styles.turnsOn}>
          <strong>Turns on</strong> {c.turnsOn.title}
        </p>
      )}
      {role && (
        <p className={styles.role} data-relation={role.relation} data-strength={role.strength}>
          <strong>
            {STRENGTH_LABEL[role.strength]} {role.relation === "SUPPORTS" ? "for" : "against"}
          </strong>{" "}
          {role.title}
          {c.arguesIn.length > 1 && <span className={styles.others}> and {c.arguesIn.length - 1} more</span>}
        </p>
      )}
      {c.args.length > 0 && (
        <div data-quiet={quietCase} className={styles.graphic}>
          <div className={styles.figure}>
            <ArgumentMarks args={c.args} />
          </div>
          <p className={styles.words}>
            {c.supportsCount} {c.supportsCount === 1 ? "argument" : "arguments"} for, {c.contradictsCount} against
          </p>
        </div>
      )}
      {c.raterCount === 0 ? (
        <p className={styles.words}>Not yet rated</p>
      ) : (
        <ResultsGate claimId={c.id} raters={c.raterCount} instead={<p className={styles.words}>{people}</p>}>
          <div data-quiet={quietRating} className={styles.graphic}>
            <div className={styles.figure}>
              <RaterMarks positions={c.positions} />
            </div>
            <p className={styles.words}>
              {agree} of {c.raterCount} agree
            </p>
            <div className={styles.verdict}>
              <div className={`${styles.figure} ${styles.square}`}>
                <TwoAxisPlot positions={c.positions} variant="mini" />
              </div>
              <p>
                <strong>{tag.label}</strong> {tag.meaning} <span className={styles.others}>{c.raterCount} rated.</span>
              </p>
            </div>
          </div>
        </ResultsGate>
      )}
    </>
  );

  return <CardFaces debate={c.isRoot} heading={heading} glance={glance} more={more} />;
}
