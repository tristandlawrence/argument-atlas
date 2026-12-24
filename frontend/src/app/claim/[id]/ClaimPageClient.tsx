"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TypeBadge, EvidenceBadge, TagBadge } from "@/components/ClassificationBadge";
import { ContestedBanner } from "@/components/ContestedBanner";
import { ConnectionRowList } from "@/components/ConnectionRowList";
import { WeighingSheet } from "@/components/WeighingSheet";
import { RateClaim } from "@/components/RateClaim";
import { EditPanel } from "@/components/EditPanel";
import { Markdown } from "@/components/Markdown";
import { fetchClaim } from "@/lib/api";
import { TURNS_ON_MIN_RATERS, type ClaimDetail } from "@/lib/types";
import styles from "./ClaimPage.module.css";

export function ClaimPageClient({ initialClaim }: { initialClaim: ClaimDetail }) {
  const [claim, setClaim] = useState(initialClaim);
  const [editOpen, setEditOpen] = useState(false);
  const [headerGone, setHeaderGone] = useState(false);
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

  async function refetch() {
    const fresh = await fetchClaim(claim.slug);
    if (fresh) setClaim(fresh);
  }

  // The live question, held to the same confidence rule as "Turns on" in lists.
  const turnsOn = [...claim.supports, ...claim.contradicts].find(
    (r) => r.contentious && !r.contentious.reviewDue && r.claimItself.raterCount >= TURNS_ON_MIN_RATERS,
  );

  return (
    <main className={styles.main}>
      <div className={`${styles.stickyBar} ${headerGone ? styles.stickyBarVisible : ""}`} aria-hidden={!headerGone}>
        <div className={styles.stickyInner}>
          <span className={styles.stickyTitle}>{claim.title}</span>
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
            {claim.body && <Markdown source={claim.body} className={styles.bodyProse} />}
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

      <WeighingSheet supports={claim.supports} contradicts={claim.contradicts} onMutated={refetch} />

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

      <section className={styles.section}>
        <h2 className={styles.sectionHeading}>How we got here</h2>
        <div className={styles.contextGrid}>
          <div>
            <Markdown source={claim.contextBackground} className={styles.prose} />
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
                <Markdown source={claim.contextDisagreement} className={styles.sideCardText} />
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

      <RateClaim claimId={claim.id} claimTitle={claim.title} votes={claim.votes} voices={claim.voices} onMutated={refetch} />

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
