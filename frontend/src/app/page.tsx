import Link from "next/link";
import { ClaimCard } from "@/components/ClaimCard";
import { GraphicsSetting } from "@/components/GraphicsSetting";
import { ListCarousel, type Slide } from "@/components/ListCarousel";
import { BY } from "@/lib/browserState";
import { toCards } from "@/lib/claimCards";
import { loadClaims, loadGraph } from "@/lib/data.server";
import { SLICES } from "@/lib/slices";
import styles from "./home.module.css";

const SHOWN = 6;

/**
 * The front door: the debates first, then the other lists beside them, each a
 * recommended slice of the claims browser at /claims.
 */
export default async function Home() {
  const [claims, graph] = await Promise.all([loadClaims(), loadGraph()]);
  const cards = toCards(claims, graph);

  // In the claims browser's own order, so that "See more like this" carries on where a list here stops.
  const slides = SLICES.map(({ key, title, blurb, params, test }): Slide => {
    const list = cards.filter(test).sort(BY.raters);
    return {
      key,
      title,
      blurb,
      count: list.length,
      more: list.length > SHOWN ? `/claims?${new URLSearchParams({ ...params, from: String(SHOWN) })}` : null,
      cards: list.slice(0, SHOWN).map((c) => <ClaimCard key={c.id} c={c} />),
    };
  }).filter((s) => s.count > 0);

  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <h1 className={styles.heading}>Arguments worth having</h1>
        <p className={styles.lede}>Public debates, taken apart so you can see what each side rests on, and where it currently turns.</p>
      </section>
      <ListCarousel slides={slides} />
      <div className={styles.browse}>
        <Link href="/claims">Browse all {claims.length} claims</Link>
        <GraphicsSetting />
      </div>
    </main>
  );
}
