import type { Raters } from "@/lib/types";
import styles from "./Marks.module.css";

/** Up to ten raters are drawn one by one. Past that, ten people stand for everyone, so the row never outgrows a card. */
const SAMPLE = 10;

/**
 * Who rated a claim: agree in green on the left of the line, disagree in red on the right, paler if they don't
 * think it well made.
 */
export function RaterMarks({ raters, compact }: { raters: Raters; /** One line, with the percentages at either end. */ compact?: boolean }) {
  const { agreeWell, agreePoor, disagreeWell, disagreePoor } = raters;
  const total = agreeWell + agreePoor + disagreeWell + disagreePoor;
  const [aw, ap, dw, dp] =
    total > SAMPLE ? sample([agreeWell, agreePoor, disagreeWell, disagreePoor], total) : [agreeWell, agreePoor, disagreeWell, disagreePoor];
  const agree = Math.round(((agreeWell + agreePoor) / total) * 100);
  const people = (n: number, well: boolean, says: string) =>
    Array.from({ length: n }, (_, i) => <Person key={`${well}${i}`} well={well} says={`${says}, ${well ? "well made" : "not well made"}`} />);

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ""}`}>
      <span className={`${styles.side} ${styles.left} ${styles.supports}`}>
        {people(aw, true, "Agrees")}
        {people(ap, false, "Agrees")}
      </span>
      <span className={styles.line} />
      <span className={`${styles.side} ${styles.contradicts}`}>
        {people(dw, true, "Disagrees")}
        {people(dp, false, "Disagrees")}
      </span>
      <span className={`${styles.label} ${styles.left} ${styles.supportsInk}`}>
        {agree}%{compact ? "" : " agree"}
      </span>
      <span className={`${styles.label} ${styles.contradictsInk}`}>
        {100 - agree}%{compact ? "" : " disagree"}
      </span>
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
    <svg width="11" height="20" viewBox="0 0 11 20" className={well ? undefined : styles.pale} role="img" aria-label={says}>
      <title>{says}</title>
      <circle cx="5.5" cy="4" r="3.5" fill="currentColor" />
      <path d="M.5 20V13.5a5 5 0 0 1 10 0V20Z" fill="currentColor" />
    </svg>
  );
}
