import type { Raters } from "@/lib/types";
import styles from "./Marks.module.css";

/** Up to this many raters are drawn one by one; past it, ten people stand for everyone. */
const MAX = 20;
const SAMPLE = 10;

/**
 * Who rated a claim: agree on the left of the line, disagree on the right, filled in if they think it well made.
 * People are never red or green. On a card those colours say which side an argument is on, and someone can agree
 * with an argument against.
 */
export function RaterMarks({ raters }: { raters: Raters }) {
  const { agreeWell, agreePoor, disagreeWell, disagreePoor } = raters;
  const total = agreeWell + agreePoor + disagreeWell + disagreePoor;
  const [aw, ap, dw, dp] =
    total > MAX ? sample([agreeWell, agreePoor, disagreeWell, disagreePoor], total) : [agreeWell, agreePoor, disagreeWell, disagreePoor];
  const people = (n: number, well: boolean, says: string) =>
    Array.from({ length: n }, (_, i) => <Person key={`${well}${i}`} well={well} says={`${says}, ${well ? "well made" : "not well made"}`} />);

  return (
    <div className={styles.wrap}>
      <span className={`${styles.side} ${styles.left}`}>
        {people(aw, true, "Agrees")}
        {people(ap, false, "Agrees")}
      </span>
      <span className={styles.line} />
      <span className={styles.side}>
        {people(dw, true, "Disagrees")}
        {people(dp, false, "Disagrees")}
      </span>
      <span className={`${styles.label} ${styles.left}`}>{agreeWell + agreePoor} people agree</span>
      <span className={styles.label}>{disagreeWell + disagreePoor} disagree</span>
    </div>
  );
}

/** Shares ten places out in proportion, giving the odd ones to whoever rounding short-changed most. */
function sample(counts: number[], total: number) {
  const exact = counts.map((n) => (n / total) * SAMPLE);
  const places = exact.map(Math.floor);
  const short = SAMPLE - places.reduce((a, b) => a + b, 0);
  const order = exact.map((_, i) => i).sort((a, b) => exact[b] - places[b] - (exact[a] - places[a]));
  for (const i of order.slice(0, short)) places[i]++;
  return places;
}

function Person({ well, says }: { well: boolean; says: string }) {
  return (
    <svg width="11" height="20" viewBox="0 0 11 20" className={well ? styles.solid : styles.hollow} role="img" aria-label={says}>
      <title>{says}</title>
      <circle cx="5.5" cy="4" r="3" />
      <path d="M1 19V13.5a4.5 4.5 0 0 1 9 0V19Z" />
    </svg>
  );
}
