import Link from "next/link";
import { ArgumentMarksKey } from "@/components/ArgumentMarks";
import { ClaimCard } from "@/components/ClaimCard";
import { ListCarousel, type Slide } from "@/components/ListCarousel";
import { toCards, type CardClaim } from "@/lib/claimCards";
import { loadClaims, loadGraph } from "@/lib/data.server";
import { SLICES } from "@/lib/slices";
import { showTurnsOn } from "@/lib/types";
import styles from "./home.module.css";

const SHOWN = 6;

/**
 * The front door: the debates first, then the other lists beside them, each a
 * recommended slice of the claims browser at /claims.
 */
export default async function Home() {
  const [claims, graph] = await Promise.all([loadClaims(), loadGraph()]);
  const cards = toCards(claims, graph);

  const slide = (key: string, title: string, blurb: string, params: Record<string, string>, list: CardClaim[]): Slide => ({
    key,
    title,
    blurb,
    count: list.length,
    shown: Math.min(SHOWN, list.length),
    href: `/claims?${new URLSearchParams(params)}`,
    cards: list.slice(0, SHOWN).map((c) => <ClaimCard key={c.id} c={c} />),
  });

  // Debates with a confident live question first, then by how many people have rated them.
  const debates = cards.filter((c) => c.isRoot).sort((a, b) => Number(showTurnsOn(b)) - Number(showTurnsOn(a)) || b.raterCount - a.raterCount);
  const slides = [
    slide("debates", "Debates", "Where each argument starts, and the claim it currently turns on.", { status: "ROOT" }, debates),
    ...SLICES.map((s) =>
      slide(
        s.key,
        s.title,
        s.blurb,
        s.params,
        cards.filter(s.test).sort((a, b) => b.raterCount - a.raterCount),
      ),
    ),
  ].filter((s) => s.count > 0);

  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <h1 className={styles.heading}>Arguments worth having</h1>
          <p className={styles.lede}>Public debates, taken apart so you can see what each side rests on, and where it currently turns.</p>
        </div>
        <ArgumentMarksKey />
      </section>
      <ListCarousel slides={slides} />
      <p className={styles.browse}>
        <Link href="/claims">Browse all {claims.length} claims</Link>
      </p>
    </main>
  );
}
