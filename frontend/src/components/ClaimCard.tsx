import Link from "next/link";
import { ArgumentMarks } from "./ArgumentMarks";
import type { CardClaim } from "@/lib/claimCards";
import { EVIDENCE_LABEL, QUADRANT_COPY, STRENGTH_LABEL, TYPE_LABEL } from "@/lib/copy";
import { quadrantOf, showTurnsOn } from "@/lib/types";
import styles from "./ClaimCard.module.css";

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/**
 * One claim as a card; the whole card is a link. A claim with arguments shows how its case is built. One that
 * argues inside something else says what it is for or against, since most claims have nothing beneath them.
 */
export function ClaimCard({ c }: { c: CardClaim }) {
  const quadrant = quadrantOf(c);
  const role = c.arguesIn[0];
  // Few claims have enough raters for a percentage to mean much, so say how many people that is.
  const agree = Math.round(((c.agreePct ?? 0) * c.raterCount) / 100);

  return (
    <article className={styles.card} data-debate={c.isRoot || undefined}>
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
        {c.args.length > 0 && <ArgumentMarks args={c.args} compact={!c.isRoot} />}
        <p className={styles.stats}>
          <span>{c.raterCount > 0 ? `${agree} of ${c.raterCount} agree` : "Not yet rated"}</span>
          {c.raterCount > 0 && <span title={QUADRANT_COPY[quadrant]}>{sentence(quadrant)}</span>}
        </p>
      </div>
    </article>
  );
}
