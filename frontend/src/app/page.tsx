import Link from "next/link";
import { ArgumentMarks, ArgumentMarksKey } from "@/components/ArgumentMarks";
import { loadClaims, loadGraph } from "@/lib/data.server";
import { SLICES } from "@/lib/slices";
import { showTurnsOn } from "@/lib/types";
import styles from "./home.module.css";

/**
 * The front door: every debate, what each side rests on, and where it turns.
 * The filtered views and the full browser at /claims come after.
 */
export default async function Home() {
  const [claims, graph] = await Promise.all([loadClaims(), loadGraph()]);
  // Debates with a confident live question first, then by how many people have rated them.
  const debates = claims
    .filter((c) => c.isRoot)
    .sort((a, b) => Number(showTurnsOn(b)) - Number(showTurnsOn(a)) || b.raterCount - a.raterCount);
  const ways = SLICES.map((s) => ({ ...s, count: claims.filter(s.test).length })).filter((s) => s.count > 0);

  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <h1 className={styles.heading}>Arguments worth having</h1>
          <p className={styles.lede}>Public debates, taken apart so you can see what each side rests on, and where it currently turns.</p>
        </div>
        <ArgumentMarksKey />
      </section>

      <ul className={styles.debates}>
        {debates.map((c) => (
          <li key={c.id} className={styles.debate}>
            <div className={styles.debateText}>
              <h2 className={styles.debateTitle}>
                <Link href={`/claim/${c.slug}`}>{c.title}</Link>
              </h2>
              {showTurnsOn(c) && c.turnsOn && (
                <p className={styles.turnsOn}>
                  <strong>Turns on</strong> {c.turnsOn.title}
                </p>
              )}
            </div>
            <div className={styles.debateMarks}>
              <ArgumentMarks args={graph.edges.filter((e) => e.to === c.id)} />
            </div>
          </li>
        ))}
      </ul>

      <section className={styles.ways}>
        <h2 className={styles.waysHeading}>Other ways in</h2>
        <ul className={styles.waysList}>
          {ways.map((s) => (
            <li key={s.key}>
              <Link href={`/claims?${new URLSearchParams(s.params).toString()}`} title={s.blurb}>
                {s.title} ({s.count})
              </Link>
            </li>
          ))}
          <li>
            <Link href="/claims">All claims ({claims.length})</Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
