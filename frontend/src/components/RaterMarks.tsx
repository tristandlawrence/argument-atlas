import type { Position } from "@/lib/types";
import styles from "./Marks.module.css";

/** Up to ten raters are drawn one by one. Past that, ten people stand for everyone, so the row never outgrows a card. */
const SAMPLE = 10;

/**
 * Who rated a claim, on one line: disagree in red on the left, agree in green on the right, and anyone in between in
 * grey in the middle. People are paler if they don't rate it well made. That is the same way round as the graph (TwoAxisPlot), which says how strongly.
 */
export function RaterMarks({ positions }: { positions: Position[] }) {
  const people = (side: (agree: number) => boolean, well: boolean) =>
    positions.filter((p) => side(p.agree) && p.well >= 4 === well).reduce((n, p) => n + p.count, 0);
  const counts = [disagrees, neither, agrees].flatMap((side) => [people(side, true), people(side, false)]);
  const total = counts.reduce((a, b) => a + b, 0);
  const pct = (i: number) => Math.round(((counts[i] + counts[i + 1]) / total) * 100);
  const drawn = total > SAMPLE ? sample(counts, total) : counts;
  const row = (i: number, says: string) => (
    <>
      <People n={drawn[i]} says={`${says}, well made`} />
      <People n={drawn[i + 1]} says={`${says}, not rated well made`} pale />
    </>
  );

  return (
    <div className={styles.raters}>
      <span className={`${styles.label} ${styles.contradictsInk}`} title="Disagree">
        {pct(0)}%
      </span>
      <span className={`${styles.side} ${styles.left} ${styles.contradicts}`}>{row(0, "Disagrees")}</span>
      {drawn[2] + drawn[3] > 0 ? (
        <span className={`${styles.side} ${styles.neither}`}>{row(2, "In between")}</span>
      ) : (
        <span className={styles.line} />
      )}
      <span className={`${styles.side} ${styles.supports}`}>{row(4, "Agrees")}</span>
      <span className={`${styles.label} ${styles.supportsInk}`} title="Agree">
        {pct(4)}%
      </span>
    </div>
  );
}

const agrees = (n: number) => n >= 4;
const neither = (n: number) => n === 3;
const disagrees = (n: number) => n <= 2;

/** Shares ten places out in proportion, giving the odd ones to whoever rounding short-changed most. */
function sample(counts: number[], total: number) {
  const exact = counts.map((n) => (n / total) * SAMPLE);
  const places = exact.map(Math.floor);
  const short = SAMPLE - places.reduce((a, b) => a + b, 0);
  const order = exact.map((_, i) => i).sort((a, b) => exact[b] - places[b] - (exact[a] - places[a]));
  for (const i of order.slice(0, short)) places[i]++;
  return places;
}

function People({ n, says, pale }: { n: number; says: string; pale?: boolean }) {
  return Array.from({ length: n }, (_, i) => (
    <svg key={i} width="11" height="20" viewBox="0 0 11 20" className={pale ? styles.pale : undefined} role="img" aria-label={says}>
      <title>{says}</title>
      <circle cx="5.5" cy="4" r="3.5" fill="currentColor" />
      <path d="M.5 20V13.5a5 5 0 0 1 10 0V20Z" fill="currentColor" />
    </svg>
  ));
}
