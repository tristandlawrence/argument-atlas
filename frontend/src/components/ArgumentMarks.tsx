import type { ConnectionRelation, ConnectionStrength } from "@/lib/types";
import { STRENGTH_LABEL } from "@/lib/copy";
import styles from "./Marks.module.css";

const ORDER: ConnectionStrength[] = ["DECISIVE", "RELEVANT", "TANGENTIAL"];
const HEIGHT: Record<ConnectionStrength, number> = { DECISIVE: 32, RELEVANT: 22, TANGENTIAL: 13 };

type Argument = { relation: ConnectionRelation; strength: ConnectionStrength };

/**
 * A claim's case at a glance: one small page per argument, for on the left of the line and against on the right,
 * taller for stronger, strongest nearest the line. It is not a score, so nothing is summed.
 */
export function ArgumentMarks({ args }: { args: Argument[] }) {
  const side = (relation: ConnectionRelation) =>
    args.filter((a) => a.relation === relation).sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength));
  const supports = side("SUPPORTS");
  const contradicts = side("CONTRADICTS");
  const pages = (list: Argument[], word: string) => list.map((a, i) => <Page key={i} strength={a.strength} word={word} />);
  const count = (n: number) => `${n} ${n === 1 ? "argument" : "arguments"}`;

  return (
    <div className={styles.wrap}>
      <span className={`${styles.side} ${styles.left} ${styles.supports}`}>{pages(supports, "for")}</span>
      <span className={styles.line} />
      <span className={`${styles.side} ${styles.contradicts}`}>{pages(contradicts, "against")}</span>
      <span className={`${styles.label} ${styles.left} ${styles.supportsInk}`}>{count(supports.length)} for</span>
      <span className={`${styles.label} ${styles.contradictsInk}`}>{count(contradicts.length)} against</span>
    </div>
  );
}

function Page({ strength, word }: { strength: ConnectionStrength; word: string }) {
  const h = HEIGHT[strength];
  const lines = Array.from({ length: Math.floor((h - 7) / 4) }, (_, i) => `M3 ${8.5 + i * 4}H10`).join("");
  return (
    <svg width="13" height={h} viewBox={`0 0 13 ${h}`} role="img" aria-label={`${STRENGTH_LABEL[strength]} argument ${word}`}>
      <title>{`${STRENGTH_LABEL[strength]} argument ${word}`}</title>
      <path d={`M0 0H8.5L13 4.5V${h}H0Z`} fill="currentColor" />
      <path d={`M8.5 0V4.5H13${lines}`} className={styles.print} />
    </svg>
  );
}
