import Link from "next/link";
import { ClaimCard } from "@/components/ClaimCard";
import { GraphicsSetting } from "@/components/GraphicsSetting";
import { ListCarousel, type Slide } from "@/components/ListCarousel";
import { BY } from "@/lib/browserState";
import { toCards } from "@/lib/claimCards";
import { loadClaims, loadGraph } from "@/lib/data.server";
import { inPlace, PLACE_LABEL, PLACES } from "@/lib/places";
import { SLICES } from "@/lib/slices";
import styles from "./home.module.css";

const SHOWN = 6;
const HOMEPAGE_SLICES = SLICES.filter(({ key }) => key !== "needs-evidence" && key !== "competing-proposals");

/**
 * The front door: the debates first, then the other lists beside them, each a
 * recommended slice of the claims browser at /claims.
 */
export default async function Home() {
  const [claims, graph] = await Promise.all([loadClaims(), loadGraph()]);
  const cards = toCards(claims, graph);

  // In the claims browser's own order, so that "See more like this" carries on where a list here stops.
  const slides = HOMEPAGE_SLICES.map(({ key, title, blurb, params, test }): Slide => {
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

  const debates = claims.filter((c) => c.isRoot);
  const places = PLACES.map((p) => ({ key: p, count: debates.filter((c) => inPlace(c.place, p)).length })).filter((p) => p.count > 0);

  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <h1 className={styles.heading}>Arguments worth having</h1>
        <p className={styles.lede}>Public debates, taken apart so you can see what each side rests on, and where it currently turns.</p>
      </section>
      <nav className={styles.places} aria-label="Debates by place">
        <span>Debates about</span>
        {places.map((p) => (
          <Link key={p.key} href={`/claims?status=root&place=${p.key.toLowerCase()}`}>
            {PLACE_LABEL[p.key]} <span>({p.count})</span>
          </Link>
        ))}
      </nav>
      <ListCarousel slides={slides} />
      <div className={styles.browse}>
        <Link href="/claims">Browse all {claims.length} claims</Link>
        <GraphicsSetting />
      </div>
    </main>
  );
}
