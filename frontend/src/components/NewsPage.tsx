"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { ArticleVote } from "./ArticleVote";
import { GroupName } from "./GroupName";
import { ReturnVote, type OpenedArticle } from "./ReturnVote";
import { SourceReader } from "./SourceReader";
import { useSession } from "@/lib/authClient";
import { day } from "@/lib/copy";
import { opensInReader } from "@/lib/embeddable";
import { noteOpened, useMyArticles } from "@/lib/myArticles";
import { loadVotes, onVotesChange, votesOf } from "@/lib/myVotes";
import { NEWS_LISTS, newsFor, newsFrom, newsParams, type NewsState, type Side } from "@/lib/news";
import { inPlace, PLACE_LABEL, PLACES } from "@/lib/places";
import { IS_STATIC } from "@/lib/static";
import type { NewsItem, VoiceStance } from "@/lib/types";
import styles from "./NewsPage.module.css";

const PAGE = 20;
const STANCE: Record<VoiceStance, { label: string; className: string }> = {
  SUPPORTS: { label: "For", className: styles.for },
  CONTRADICTS: { label: "Against", className: styles.against },
  MIXED: { label: "Both sides of", className: styles.mixed },
};
const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** Whether this person has turned on lists made from their own ratings. Off until they do, and remembered on this device only. */
const CHOICE = "newsFromMyRatings";
const choiceListeners = new Set<() => void>();
function setChoice(on: boolean) {
  if (on) localStorage.setItem(CHOICE, "yes");
  else localStorage.removeItem(CHOICE);
  choiceListeners.forEach((fn) => fn());
}
const useChoice = () =>
  useSyncExternalStore(
    (fn) => {
      choiceListeners.add(fn);
      return () => {
        choiceListeners.delete(fn);
      };
    },
    () => localStorage.getItem(CHOICE) === "yes",
    () => false,
  );

const neverChanges = () => () => {};

export function NewsPage({ items }: { items: NewsItem[] }) {
  const sp = useSearchParams();
  const [s, setS] = useState<NewsState>(() => newsFrom(new URLSearchParams(sp)));
  const [shown, setShown] = useState(PAGE);
  const [reading, setReading] = useState<NewsItem | null>(null);
  const [openedArticle, setOpenedArticle] = useState<OpenedArticle | null>(null);
  const trigger = useRef<HTMLAnchorElement>(null);

  const { data } = useSession();
  // The page is built without a reader, and the first render has to match it.
  const started = useSyncExternalStore(neverChanges, () => true, () => false);
  const userId = (started && data?.user.id) || null;
  const personal = useChoice() && userId !== null;
  const mine = useSyncExternalStore(
    onVotesChange,
    () => (personal ? votesOf(userId) : null),
    () => null,
  );
  useEffect(() => {
    if (personal && userId) loadVotes(userId);
  }, [personal, userId]);

  function set(patch: Partial<NewsState>) {
    setS((prev) => ({ ...prev, ...patch }));
    setShown(PAGE);
  }

  /** A debate picked in The other side stays with that list, unless the filters are open and show it. */
  const choose = (list: NewsState["list"]) => set(s.list === "other-side" && !filtering ? { list, debate: "" } : { list });

  // The view is linkable, without a history entry for every letter typed.
  useEffect(() => {
    const qs = newsParams(s).toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [s]);

  const options = useMemo(() => {
    const claims = items.flatMap((n) => n.claims);
    const debates = new Map(claims.map((c) => [c.debate.slug, c.debate.title]));
    return {
      debates: [...debates].sort((a, b) => a[1].localeCompare(b[1])),
      tags: [...new Set(claims.flatMap((c) => c.tags))].sort(),
      places: PLACES.filter((p) => claims.some((c) => inPlace(c.place, p))),
    };
  }, [items]);

  const list = NEWS_LISTS.find((l) => l.key === s.list)!;
  const found = newsFor(items, s, mine);
  const filterCount = [s.q, s.tag, s.place, s.list === "other-side" ? "" : s.debate].filter(Boolean).length;
  const [filtering, setFiltering] = useState(filterCount > 0);
  const picking = s.list === "other-side" && !personal;

  function open(item: NewsItem, event: MouseEvent<HTMLAnchorElement>) {
    noteOpened(item.url);
    const newTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (newTab || !opensInReader(item.url)) {
      setOpenedArticle({ voiceId: item.voiceId, url: item.url, title: item.title });
      return;
    }
    event.preventDefault();
    trigger.current = event.currentTarget;
    setOpenedArticle(null);
    setReading(item);
  }

  const debateSelect = (none: string) => (
    <select aria-label="Debate" value={s.debate} onChange={(e) => set({ debate: e.target.value })}>
      <option value="">{none}</option>
      {options.debates.map(([slug, title]) => (
        <option key={slug} value={slug}>
          {title}
        </option>
      ))}
    </select>
  );

  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>News</h1>
      <div className={styles.tabs} role="group" aria-label="Lists">
        {NEWS_LISTS.map((l) => (
          <button key={l.key} type="button" aria-pressed={l.key === s.list} onClick={() => choose(l.key)}>
            {l.title}
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <p>{list.blurb}</p>
        <button type="button" className={styles.filterButton} aria-expanded={filtering} aria-controls="news-filters" onClick={() => setFiltering(!filtering)}>
          {filterCount > 0 ? `Search and filter (${filterCount})` : "Search and filter"}
        </button>
      </div>
      {filtering && (
        <div id="news-filters" className={styles.filters}>
          <input type="search" placeholder="Search articles" aria-label="Search articles" value={s.q} onChange={(e) => set({ q: e.target.value })} />
          {debateSelect("All debates")}
          <select aria-label="Topic" value={s.tag} onChange={(e) => set({ tag: e.target.value })}>
            <option value="">All topics</option>
            {options.tags.map((t) => (
              <option key={t} value={t}>
                {sentence(t)}
              </option>
            ))}
          </select>
          <select aria-label="Place" value={s.place} onChange={(e) => set({ place: e.target.value })}>
            <option value="">Anywhere</option>
            {options.places.map((p) => (
              <option key={p} value={p}>
                {PLACE_LABEL[p]}
              </option>
            ))}
          </select>
        </div>
      )}

      {s.list === "other-side" && (
        <div className={styles.choose}>
          {picking && (
            <div className={styles.sides} role="group" aria-label="Your side">
              {!filtering && debateSelect("Pick a debate")}
              <span>I am mostly</span>
              {(["SUPPORTS", "CONTRADICTS"] as Side[]).map((side) => (
                <button key={side} type="button" aria-pressed={s.side === side} onClick={() => set({ side })}>
                  {side === "SUPPORTS" ? "for it" : "against it"}
                </button>
              ))}
            </div>
          )}
          {userId && (
            <label className={styles.optIn}>
              <input type="checkbox" checked={personal} onChange={(e) => setChoice(e.target.checked)} />
              <span>
                Choose for me from my own ratings. This happens on your device. No party or advertiser sees it, and party material is never chosen this way.
              </span>
            </label>
          )}
        </div>
      )}

      <p className={filterCount > 0 ? styles.count : "sr-only"} role="status">
        {found.length} {found.length === 1 ? "article" : "articles"}
      </p>
      {found.length === 0 && (
        <p className={styles.empty}>
          {picking && !s.debate
            ? "Pick a debate to see the best case for the other side."
            : personal && s.list === "other-side"
              ? "None yet. Rate some claims, and articles that argue the other way will show here."
              : "No articles match. Try removing a filter."}
        </p>
      )}

      <ol className={styles.list}>
        {found.slice(0, shown).map((n) => (
          <Article key={n.url} n={n} onOpen={(e) => open(n, e)} hideResults={userId !== null} />
        ))}
      </ol>
      {found.length > shown && (
        <button type="button" className={styles.more} onClick={() => setShown(shown + PAGE)}>
          Show {Math.min(PAGE, found.length - shown)} more of {found.length - shown}
        </button>
      )}
      {IS_STATIC && <p className={styles.count}>The ratings on this copy are made-up examples.</p>}

      {reading && (
        <SourceReader
          source={reading}
          ratingLabel="Rate this article"
          onClose={() => {
            setReading(null);
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          <ArticleVote voiceId={reading.voiceId} url={reading.url} />
        </SourceReader>
      )}
      {openedArticle && <ReturnVote key={openedArticle.url} article={openedArticle} onDone={() => setOpenedArticle(null)} />}
    </main>
  );
}

function Article({ n, onOpen, hideResults }: { n: NewsItem; onOpen: (e: MouseEvent<HTMLAnchorElement>) => void; hideResults: boolean }) {
  const answers = useMyArticles()[n.url];
  const rated = !!answers && answers.agree !== null && answers.well !== null;
  return (
    <li className={styles.article}>
      <p className={styles.meta}>
        {n.kind === "party" && <strong className={styles.party}>Party material</strong>}
        {n.group && (
          <>
            <GroupName group={n.group} link /> ·{" "}
          </>
        )}
        {[n.outlet, n.publishedOn ? day(n.publishedOn) : "No date given"].join(" · ")}
      </p>
      <h2 className={styles.title}>
        <a href={n.url} target="_blank" rel="noopener noreferrer" onClick={onOpen} onAuxClick={(e) => e.button === 1 && onOpen(e)}>
          {n.title}
          {!opensInReader(n.url) && <span className={styles.out}> ↗</span>}
        </a>
      </h2>
      {n.adds && (
        <p className={styles.adds}>
          <strong>What it adds:</strong> {n.adds}
        </p>
      )}
      <ul className={styles.claims} aria-label="Claims it argues about">
        {n.claims.map((c) => (
          <li key={c.id}>
            <span className={STANCE[c.stance].className}>{STANCE[c.stance].label}</span> <Link href={`/claim/${c.slug}`}>{c.title}</Link>
          </li>
        ))}
      </ul>
      {n.agreePct !== null && (!hideResults || rated) && (
        <p className={styles.meta}>
          {n.agreePct}% persuaded, {n.wellConstructedPct}% say well made, {n.raterCount} raters
        </p>
      )}
      {answers && <ArticleVote voiceId={n.voiceId} url={n.url} />}
    </li>
  );
}
