"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { TypeBadge, EvidenceBadge, TagBadge } from "@/components/ClassificationBadge";
import { ContestedBanner } from "@/components/ContestedBanner";
import { ConnectionRowList } from "@/components/ConnectionRowList";
import { WeighingSheet } from "@/components/WeighingSheet";
import { RateClaim } from "@/components/RateClaim";
import type { SourcePreview } from "@/components/SourceReader";
import { EditPanel } from "@/components/EditPanel";
import { Markdown } from "@/components/Markdown";
import { DebateStage, GroupPositions, WayOf, Ways } from "@/components/DebateFacts";
import { ReturnVote, type OpenedArticle } from "@/components/ReturnVote";
import { fetchClaim } from "@/lib/api";
import { opensInReader } from "@/lib/embeddable";
import { noteOpened } from "@/lib/myArticles";
import { TURNS_ON_MIN_RATERS, type ClaimDetail } from "@/lib/types";
import styles from "./ClaimPage.module.css";

const sections = [
  { id: "sources", label: "Sources" },
  { id: "arguments", label: "Arguments" },
  { id: "ways", label: "Ways of doing this" },
  { id: "positions", label: "Where groups stand" },
  { id: "background", label: "Background" },
  { id: "rating", label: "Rate" },
];

export function ClaimPageClient({ initialClaim }: { initialClaim: ClaimDetail }) {
  const [claim, setClaim] = useState(initialClaim);
  const [editOpen, setEditOpen] = useState(false);
  const [headerGone, setHeaderGone] = useState(false);
  const [source, setSource] = useState<SourcePreview | null>(null);
  const [openedArticle, setOpenedArticle] = useState<OpenedArticle | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const sourcesRef = useRef<HTMLDetailsElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sourceTrigger = useRef<HTMLAnchorElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // The compact bar appears once the claim header has scrolled off, so the
  // title and the edit control stay in reach down the whole page.
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([entry]) => setHeaderGone(!entry.isIntersecting), { threshold: 0 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const page = mainRef.current;
    const bar = stickyRef.current;
    if (!page || !bar) return;
    let frame = 0;

    function trackSection() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const cutoff = (bar?.offsetHeight ?? 0) + 24;
        const current = sections.findLast(({ id }) => {
          const section = page?.querySelector(`#${id}`);
          return section && section.getBoundingClientRect().top <= cutoff;
        });
        setActiveSection(current?.id ?? null);
      });
    }

    trackSection();
    document.addEventListener("scroll", trackSection, { passive: true });
    const resize = new ResizeObserver(trackSection);
    resize.observe(page);
    resize.observe(bar);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", trackSection);
      resize.disconnect();
    };
  }, []);

  async function refetch() {
    const fresh = await fetchClaim(claim.slug);
    if (fresh) setClaim(fresh);
  }

  function openSource(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[data-preview-voice], [data-preview-sources] a");
    if (!link?.href) return;
    const url = new URL(link.href);
    if (!["http:", "https:"].includes(url.protocol) || url.origin === window.location.origin) return;

    const voice = claim.voices.find((v) => v.id === link.dataset.previewVoice);
    if (voice) noteOpened(voice.url);
    const newTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    // The link opens the page itself, and a voice is rated on the way back.
    if (newTab || !opensInReader(link.href)) {
      if (voice) setOpenedArticle({ voiceId: voice.id, url: voice.url, title: voice.title });
      return;
    }
    event.preventDefault();
    sourceTrigger.current = link;
    setSource({ url: url.href, title: voice?.title ?? link.textContent?.trim() ?? url.hostname, voiceId: voice?.id });
  }

  function closeSource() {
    setSource(null);
    sourceTrigger.current?.focus({ preventScroll: true });
  }

  // The live question, held to the same confidence rule as "Turns on" in lists.
  const turnsOn = [...claim.supports, ...claim.contradicts].find(
    (r) => r.contentious && !r.contentious.reviewDue && r.claimItself.raterCount >= TURNS_ON_MIN_RATERS,
  );

  const evidenceLinks = claim.evidenceItems.flatMap((item) =>
    item.url && /^https?:\/\//i.test(item.url) ? [{ ...item, url: item.url }] : [],
  );

  const hasSources = evidenceLinks.length > 0 || claim.voices.length > 0;
  const hasArguments = claim.supports.length > 0 || claim.contradicts.length > 0;
  const visibleSections = sections.filter(({ id }) =>
    ({ sources: hasSources, arguments: hasArguments, ways: claim.ways.length > 0, positions: claim.positions.length > 0 })[id] ?? true,
  );

  function sectionLinks(compact: boolean) {
    return visibleSections.map(({ id, label }) => (
      <a
        key={id}
        href={`#${id}`}
        aria-current={compact && activeSection === id ? "location" : undefined}
        onClick={id === "sources" ? () => {
          if (sourcesRef.current) sourcesRef.current.open = true;
        } : undefined}
      >
        {label}
      </a>
    ));
  }

  return (
    <main ref={mainRef} className={styles.main} onClick={openSource} onAuxClick={(e) => e.button === 1 && openSource(e)}>
      <div className={`${styles.stickyBar} ${headerGone ? styles.stickyBarVisible : ""}`} inert={!headerGone} ref={stickyRef}>
        <div className={styles.stickyInner}>
          <span className={styles.stickyTitle}>{claim.title}</span>
          <nav aria-label="On this claim" className={styles.stickyLinks}>{sectionLinks(true)}</nav>
          <button type="button" className={styles.stickyEdit} onClick={() => setEditOpen(true)} tabIndex={headerGone ? 0 : -1}>
            <PencilIcon /> Edit
          </button>
        </div>
      </div>

      {claim.contested && <ContestedBanner reason={claim.contested.reason} until={claim.contested.until} />}

      <div className={styles.header} ref={headerRef}>
        <div className={styles.headerTop}>
          <div className={styles.meta}>
            <Link href="/">Debates</Link>
            {claim.tags.map((tag) => (
              <TagBadge tag={tag} key={tag} plain />
            ))}
            <TypeBadge type={claim.type} plain />
            <EvidenceBadge evidenceStrength={claim.evidenceStrength} plain />
          </div>
          <div className={styles.headerActions}>
            <Link href={`/graph?focus=${claim.slug}`} className={styles.graphLink} title="See this claim and its neighbours in the graph">
              <GraphIcon /> Graph
            </Link>
            <button type="button" className={styles.editButton} onClick={() => setEditOpen(true)}>
              <PencilIcon /> Edit
            </button>
          </div>
        </div>
        <div className={styles.headerGrid}>
          <div className={styles.headerText}>
            <h1 className={styles.title}>{claim.title}</h1>
            <p className={styles.oneLiner}>{claim.oneLiner}</p>
            {claim.wayOf && <WayOf way={claim.wayOf} />}
            {claim.stage && <DebateStage stage={claim.stage} />}
            <nav aria-label="On this claim" className={styles.jumpLinks}>{sectionLinks(false)}</nav>
            {hasSources && (
              <details ref={sourcesRef} id="sources" className={`${styles.sources} ${styles.jumpTarget}`}>
                <summary>Sources <span className={styles.sourceCount}>({evidenceLinks.length + claim.voices.length})</span></summary>
                {evidenceLinks.length > 0 && (
                  <>
                    <h2>Evidence</h2>
                    <ul data-preview-sources>
                      {evidenceLinks.map((item) => (
                        <li key={item.id}>
                          <a href={item.url} target="_blank" rel="noopener noreferrer">{item.citation}</a>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {claim.voices.length > 0 && (
                  <>
                    <h2>Public voices</h2>
                    <ul>
                      {claim.voices.map((voice) => (
                        <li key={voice.id}>
                          <a href={voice.url} data-preview-voice={voice.id} target="_blank" rel="noopener noreferrer">{voice.title}</a>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </details>
            )}
            {claim.body && <Markdown previewLinks source={claim.body} className={styles.bodyProse} />}
          </div>
          {turnsOn?.contentious && (
            <div className={styles.turnsOn}>
              <p className={styles.turnsOnLabel}>What it turns on, {monthYear(turnsOn.contentious.asOf)}</p>
              <Link href={`/claim/${turnsOn.otherClaim.slug}`} className={styles.turnsOnClaim}>
                {turnsOn.otherClaim.title}
              </Link>
            </div>
          )}
        </div>
      </div>

      <div id={hasArguments ? "arguments" : undefined} className={styles.jumpTarget}>
        <WeighingSheet supports={claim.supports} contradicts={claim.contradicts} onMutated={refetch} />
      </div>

      {claim.ways.length > 0 && (
        <section id="ways" className={`${styles.section} ${styles.jumpTarget}`}>
          <h2 className={styles.sectionHeading}>Ways of doing this</h2>
          <Ways ways={claim.ways} />
        </section>
      )}

      {claim.positions.length > 0 && (
        <section id="positions" className={`${styles.section} ${styles.jumpTarget}`}>
          <h2 className={styles.sectionHeading}>Where groups stand</h2>
          <GroupPositions positions={claim.positions} />
        </section>
      )}

      {claim.usedIn.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>
            Where this claim is used <span className={styles.count}>({claim.usedIn.length})</span>
          </h2>
          {claim.stats.crossDebateUsedInCount > 0 && (
            <p className={styles.sectionNote}>{claim.stats.crossDebateUsedInCount} of these {claim.stats.crossDebateUsedInCount === 1 ? "sits" : "sit"} in other debates.</p>
          )}
          <ConnectionRowList rows={claim.usedIn} direction="upward" onMutated={refetch} />
        </section>
      )}

      <section id="background" className={`${styles.section} ${styles.jumpTarget}`}>
        <h2 className={styles.sectionHeading}>How we got here</h2>
        <div className={styles.contextGrid}>
          <div>
            <Markdown previewLinks source={claim.contextBackground} className={styles.prose} />
            {claim.timeline.length > 0 && (
              <details className={styles.timeline}>
                <summary className={styles.timelineSummary}>
                  Timeline, {claim.timeline[0].label}
                  {claim.timeline.length > 1 ? ` to ${claim.timeline[claim.timeline.length - 1].label}` : ""}
                </summary>
                {claim.timeline.map((t, i) => (
                  <div className={styles.timelineRow} key={i}>
                    <span className={styles.timelineYear}>{t.label}</span>
                    <span className={styles.timelineText}>{t.text}</span>
                  </div>
                ))}
              </details>
            )}
          </div>
          <div>
            {claim.contextDisagreement && (
              <div className={styles.sideCard}>
                <h3 className={styles.sideCardHeading}>Where the disagreement sits</h3>
                <Markdown previewLinks source={claim.contextDisagreement} className={styles.sideCardText} />
              </div>
            )}
            <div className={styles.sideCard}>
              <h3 className={styles.sideCardHeading}>This claim</h3>
              <div className={styles.statLine}>
                <span>Opened</span>
                <span className={styles.statValue}>{claim.ageLabel}</span>
              </div>
              <div className={styles.statLine}>
                <span>Revisions</span>
                <span className={styles.statValue}>
                  {claim.stats.revisionCount} by {claim.stats.revisionAuthorCount}{" "}
                  {claim.stats.revisionAuthorCount === 1 ? "person" : "people"}
                </span>
              </div>
              <div className={styles.statLine}>
                <span>Connected claims</span>
                <span className={styles.statValue}>{claim.stats.connectionCount}</span>
              </div>
              <div className={styles.statLine}>
                <span>Evidence items</span>
                <span className={styles.statValue}>{claim.stats.evidenceCount}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div id="rating" className={styles.jumpTarget}>
        <RateClaim
          claimId={claim.id}
          claimTitle={claim.title}
          votes={claim.votes}
          voices={claim.voices}
          onMutated={refetch}
          source={source}
          onCloseSource={closeSource}
        />
      </div>

      {openedArticle && <ReturnVote key={openedArticle.url} article={openedArticle} onDone={() => setOpenedArticle(null)} onRated={refetch} />}
      {editOpen && <EditPanel claim={claim} onClose={() => setEditOpen(false)} onMutated={refetch} />}
    </main>
  );
}

function monthYear(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });
}

function PencilIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" style={{ marginRight: 6, verticalAlign: -1 }}>
      <path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z" />
      <path d="M10 4l2 2" />
    </svg>
  );
}

function GraphIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" style={{ marginRight: 6, verticalAlign: -1 }}>
      <circle cx="3.5" cy="12.5" r="2" />
      <circle cx="12.5" cy="12.5" r="2" />
      <circle cx="8" cy="3.5" r="2" />
      <path d="M5 11.2 7 5.3M11 11.2 9 5.3M5.5 12.5h5" />
    </svg>
  );
}
