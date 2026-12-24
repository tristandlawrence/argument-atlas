import type { ConnectionRelation, ConnectionStrength } from "@/lib/types";
import styles from "./ArgumentMarks.module.css";

const ORDER: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];

type Argument = { relation: ConnectionRelation; strength: ConnectionStrength };

/**
 * A debate at a glance: one mark per argument, supports left of the line and
 * contradicts right, taller for stronger, strongest nearest the line. It shows
 * what each side rests on. It is not a score, so nothing is summed.
 */
export function ArgumentMarks({ args, compact = false }: { args: Argument[]; compact?: boolean }) {
  const side = (relation: ConnectionRelation) =>
    args.filter((a) => a.relation === relation).sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength));
  const supports = side("SUPPORTS");
  const contradicts = side("CONTRADICTS");
  const describe = (list: Argument[]) =>
    ORDER.map((s) => [list.filter((a) => a.strength === s).length, s.toLowerCase()] as const)
      .filter(([n]) => n > 0)
      .map(([n, s]) => `${n} ${s}`)
      .join(", ");

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ""}`}>
      <div
        className={styles.marks}
        role="img"
        aria-label={`For: ${describe(supports) || "none"}. Against: ${describe(contradicts) || "none"}.`}
      >
        <span className={`${styles.side} ${styles.supports}`}>
          {supports.map((a, i) => (
            <span key={i} className={styles.mark} data-strength={a.strength} />
          ))}
        </span>
        <span className={styles.line} />
        <span className={`${styles.side} ${styles.contradicts}`}>
          {contradicts.map((a, i) => (
            <span key={i} className={styles.mark} data-strength={a.strength} />
          ))}
        </span>
      </div>
      <span className={styles.countFor}>{supports.length} for</span>
      <span className={styles.countAgainst}>{contradicts.length} against</span>
    </div>
  );
}

export function ArgumentMarksKey() {
  return (
    <p className={styles.key}>
      Each mark is one argument.
      {ORDER.map((s) => (
        <span key={s} className={styles.keyItem}>
          <span className={styles.mark} data-strength={s} aria-hidden="true" />
          {s.charAt(0) + s.slice(1).toLowerCase()}
        </span>
      ))}
    </p>
  );
}
