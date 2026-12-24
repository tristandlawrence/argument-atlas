"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ClaimCard } from "./ClaimCard";
import { TypeBadge, TagBadge, EvidenceBadge } from "./ClassificationBadge";
import { DepthButton } from "./DepthButton";
import { GraphicsSetting } from "./GraphicsSetting";
import { ResultsGate } from "./ResultsGate";
import { Term } from "./Term";
import type { CardClaim } from "@/lib/claimCards";
import { EVIDENCE_LABEL, QUADRANT_COPY, quadrantLabel, ratingTag, TAG_COPY, TYPE_LABEL } from "@/lib/copy";
import { BY, filtersOf, fromParams, NO_FILTERS, PAGE, toParams, type BrowserState, type Sort, type View } from "@/lib/browserState";
import { DEPTH_AREA, useDepthSwipe } from "@/lib/depth";
import { inPlace, PLACE_LABEL, PLACES } from "@/lib/places";
import { SLICES } from "@/lib/slices";
import { MIN_RATERS, quadrantOf, showTurnsOn, type ClaimListItem, type Quadrant } from "@/lib/types";
import styles from "./HomeBrowser.module.css";

/**
 * The claims browser. Every classification the product uses is a filter, and
 * nothing is ever ordered by agreement. Two presentations: cards with a filter
 * rail, or a compact table with the same filters as dropdowns. Filter state is
 * mirrored into the URL so any view can be linked or pre-canned.
 */

const TYPES = ["FACT", "OPINION", "VALUE", "PROPOSAL"];
const EVIDENCE = ["STRONG", "MODERATE", "WEAK", "NONE"];
const QUADRANTS: Quadrant[] = ["COMPELLING", "STEELMAN", "PARTISAN", "WEAK", "UNRATED"];
const STATUS: { key: string; label: string; tip: string }[] = [
  { key: "ROOT", label: "Debate root", tip: "The claim at the top of a debate, with arguments beneath it." },
  { key: "ARGUMENT", label: "Argument", tip: "A claim that argues for or against something else." },
  {
    key: "CONTENTIOUS",
    label: "Has a live question",
    tip: "Has a connection editors have marked as where the debate currently turns, rated by enough people to trust.",
  },
  { key: "TURNING", label: "Is the question", tip: "Is itself the claim a debate turns on." },
  { key: "CONTESTED", label: "Contested", tip: "In contested status: edits queue for review while reading and rating stay open." },
  { key: "CROSS", label: "Used elsewhere", tip: "Appears in more than one place in the atlas." },
  { key: "UNRATED", label: "Not yet rated", tip: "Nobody has rated this claim yet. A good place to start." },
];
/** `after` completes "87 claims sorted by". */
const SORTS: { key: Sort; label: string; after: string }[] = [
  { key: "raters", label: "Most rated", after: "most rated" },
  { key: "arguments", label: "Most argued", after: "most argued" },
  { key: "newest", label: "Newest", after: "newest" },
  { key: "alpha", label: "A to Z", after: "A to Z" },
];

function matches(c: ClaimListItem, s: BrowserState) {
  const needle = s.q.trim().toLowerCase();
  if (s.tag && !c.tags.includes(s.tag)) return false;
  if (s.place && !inPlace(c.place, s.place)) return false;
  if (s.types.length && !s.types.includes(c.type)) return false;
  if (s.evidence.length && !s.evidence.includes(c.evidenceStrength)) return false;
  if (s.quadrants.length && !s.quadrants.includes(quadrantOf(c))) return false;
  for (const st of s.status) {
    if (st === "ROOT" && !c.isRoot) return false;
    if (st === "ARGUMENT" && c.isRoot) return false;
    if (st === "CONTENTIOUS" && !showTurnsOn(c)) return false;
    if (st === "TURNING" && !c.isTurningPoint) return false;
    if (st === "CONTESTED" && !c.contestedAt) return false;
    if (st === "CROSS" && c.usedInCount < 2) return false;
    if (st === "UNRATED" && c.raterCount > 0) return false;
  }
  if (needle && !`${c.title} ${c.oneLiner}`.toLowerCase().includes(needle)) return false;
  return true;
}

export function HomeBrowser({ claims, initial, from }: { claims: CardClaim[]; initial: BrowserState; from?: number }) {
  const [s, setS] = useState<BrowserState>(initial);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const set = <K extends keyof BrowserState>(k: K, v: BrowserState[K]) => setS((prev) => ({ ...prev, shown: PAGE, [k]: v }));
  const toggleIn = (k: "types" | "evidence" | "quadrants" | "status", v: string) =>
    setS((prev) => ({ ...prev, shown: PAGE, [k]: prev[k].includes(v) ? prev[k].filter((x) => x !== v) : [...prev[k], v] }));

  // Mirror state into the URL so the view is linkable; no navigation, no history entry.
  useEffect(() => {
    const qs = toParams(s).toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, [s]);

  // How many claims carry each value, so a filter says what it leads to before it is used.
  const has = (key: string) => claims.filter((c) => matches(c, { ...NO_FILTERS, status: [key] })).length;
  const tally = (of: (c: ClaimListItem) => string, value: string) => claims.filter((c) => of(c) === value).length;

  const allTags = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of claims) for (const t of c.tags) counts[t] = (counts[t] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
  }, [claims]);

  // Every place something is about, with what choosing it would show.
  const places = useMemo(
    () => PLACES.map((p) => ({ key: p, label: PLACE_LABEL[p], count: claims.filter((c) => inPlace(c.place, p)).length })).filter((p) => p.count > 0),
    [claims],
  );

  const filtered = useMemo(() => claims.filter((c) => matches(c, s)).sort(BY[s.sort]), [claims, s]);

  // Arriving from a list on the homepage: start after the claims that were already on show there.
  const listRef = useRef<HTMLOListElement>(null);
  useDepthSwipe(listRef);
  useEffect(() => {
    if (from) listRef.current?.children[from]?.scrollIntoView();
  }, [from]);

  const lists = SLICES.map((l) => ({ ...l, state: fromParams(new URLSearchParams(l.params)), count: claims.filter(l.test).length })).filter(
    (l) => l.count > 0,
  );
  const list = lists.find((l) => filtersOf(l.state) === filtersOf(s));
  const openList = (to: BrowserState) => setS((prev) => ({ ...to, view: prev.view, sort: prev.sort }));

  const activeCount = (s.tag ? 1 : 0) + (s.place ? 1 : 0) + s.types.length + s.evidence.length + s.quadrants.length + s.status.length + (s.q ? 1 : 0);
  const filterCount = activeCount - (s.q ? 1 : 0);
  const clearAll = () => setS((prev) => ({ ...prev, shown: PAGE, q: "", tag: null, place: null, types: [], evidence: [], quadrants: [], status: [] }));

  // What is filtering the list, each one removable on its own. The search box already shows what was searched for.
  const active: { label: string; clear: () => void }[] = [
    ...(s.tag ? [{ label: sentence(s.tag), clear: () => set("tag", null) }] : []),
    ...(s.place ? [{ label: PLACE_LABEL[s.place as keyof typeof PLACE_LABEL] ?? sentence(s.place), clear: () => set("place", null) }] : []),
    ...s.types.map((t) => ({ label: TYPE_LABEL[t] ?? sentence(t), clear: () => toggleIn("types", t) })),
    ...s.evidence.map((e) => ({ label: sentence(EVIDENCE_LABEL[e] ?? e), clear: () => toggleIn("evidence", e) })),
    ...s.quadrants.map((q) => ({ label: quadrantLabel(q as Quadrant), clear: () => toggleIn("quadrants", q) })),
    ...s.status.map((st) => ({ label: STATUS.find((x) => x.key === st)?.label ?? sentence(st), clear: () => toggleIn("status", st) })),
  ];
  const count = `${filtered.length} ${filtered.length === 1 ? "claim" : "claims"}`;

  const groups = (
    <>
      <FilterGroup label="Lists">
        <Chip on={filtersOf(s) === ""} onClick={() => openList(NO_FILTERS)} count={claims.length}>
          All claims
        </Chip>
        {lists.map((l) => (
          <Chip key={l.key} on={l === list} onClick={() => openList(l.state)} tip={l.blurb} count={l.count}>
            {l.title}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Topic">
        <Chip on={s.tag === null} onClick={() => set("tag", null)} count={claims.length}>
          All
        </Chip>
        {allTags.map(([t, n]) => (
          <Chip key={t} on={s.tag === t} onClick={() => set("tag", s.tag === t ? null : t)} tip={TAG_COPY[t]} count={n}>
            {sentence(t)}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Place" hint="Where the claim is about. Choosing Australia includes its states.">
        <Chip on={s.place === null} onClick={() => set("place", null)} count={claims.length}>
          Anywhere
        </Chip>
        {places.map((p) => (
          <Chip key={p.key} on={s.place === p.key} onClick={() => set("place", s.place === p.key ? null : p.key)} count={p.count}>
            {p.label}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Type" hint="Facts can be settled by evidence; values cannot. Proposals stand on both.">
        {TYPES.map((t) => (
          <Chip key={t} on={s.types.includes(t)} onClick={() => toggleIn("types", t)} count={tally((c) => c.type, t)}>
            {TYPE_LABEL[t]}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Evidence">
        {EVIDENCE.map((e) => (
          <Chip key={e} on={s.evidence.includes(e)} onClick={() => toggleIn("evidence", e)} count={tally((c) => c.evidenceStrength, e)}>
            {e === "NONE" ? "None" : sentence(EVIDENCE_LABEL[e].replace(" EVIDENCE", ""))}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="How it rates" hint="Agreement and craft are rated separately, so a claim can be well made and still unpersuasive.">
        {QUADRANTS.map((qd) => (
          <Chip
            key={qd}
            on={s.quadrants.includes(qd)}
            onClick={() => toggleIn("quadrants", qd)}
            tip={QUADRANT_COPY[qd]}
            count={tally(quadrantOf, qd)}
          >
            {quadrantLabel(qd)}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Status">
        {STATUS.map((st) => (
          <Chip key={st.key} on={s.status.includes(st.key)} onClick={() => toggleIn("status", st.key)} tip={st.tip} count={has(st.key)}>
            {st.label}
          </Chip>
        ))}
      </FilterGroup>
    </>
  );
  const search = (
    <input
      type="search"
      className={styles.search}
      placeholder="Search claims"
      value={s.q}
      onChange={(e) => set("q", e.target.value)}
      aria-label="Search claims"
      enterKeyHint="search"
      onKeyDown={(e) => {
        // Puts the phone keyboard away, which also brings Filter and Sort back.
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
  const sortSelect = (className: string) => (
    <select className={className} value={s.sort} onChange={(e) => set("sort", e.target.value as Sort)} aria-label="Sort">
      {SORTS.map((o) => (
        <option key={o.key} value={o.key}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <main className={styles.main} data-view={s.view}>
      <div className={styles.masthead}>
        <div>
          <h1 className={styles.heading}>{list?.title ?? "All claims"}</h1>
          <p className={styles.sub}>{list?.blurb ?? "Each one says a single thing, so you can check it, weigh it or argue with it."}</p>
        </div>
        <div className={styles.scope} role="group" aria-label="View">
          {(["cards", "table"] as View[]).map((v) => (
            <button key={v} type="button" className={styles.scopeTab} aria-pressed={s.view === v} onClick={() => set("view", v)}>
              {v === "cards" ? "Cards" : "Table"}
            </button>
          ))}
        </div>
      </div>

      {s.view === "table" && (
        <div className={styles.tableView}>
          <div className={styles.dropdownBar}>
            <input
              type="search"
              className={styles.searchInline}
              placeholder="Search titles…"
              value={s.q}
              onChange={(e) => set("q", e.target.value)}
              aria-label="Search claim titles"
            />
            <Dropdown
              label="Topic"
              value={s.tag ?? ""}
              onChange={(v) => set("tag", v || null)}
              options={[["", "All topics"], ...allTags.map(([t, n]) => [t, `${sentence(t)} (${n})`] as [string, string])]}
            />
            <Dropdown
              label="Place"
              value={s.place ?? ""}
              onChange={(v) => set("place", v || null)}
              options={[["", "Anywhere"], ...places.map((p) => [p.key, `${p.label} (${p.count})`] as [string, string])]}
            />
            <Dropdown
              label="Type"
              value={s.types[0] ?? ""}
              onChange={(v) => set("types", v ? [v] : [])}
              options={[["", "All types"], ...TYPES.map((t) => [t, TYPE_LABEL[t]] as [string, string])]}
            />
            <Dropdown
              label="Evidence"
              value={s.evidence[0] ?? ""}
              onChange={(v) => set("evidence", v ? [v] : [])}
              options={[["", "Any evidence"], ...EVIDENCE.map((e) => [e, sentence(EVIDENCE_LABEL[e])] as [string, string])]}
            />
            <Dropdown
              label="Rates"
              value={s.quadrants[0] ?? ""}
              onChange={(v) => set("quadrants", v ? [v] : [])}
              options={[["", "Any rating"], ...QUADRANTS.map((q) => [q, quadrantLabel(q)] as [string, string])]}
            />
            <Dropdown
              label="Status"
              value={s.status[0] ?? ""}
              onChange={(v) => set("status", v ? [v] : [])}
              options={[["", "Any status"], ...STATUS.map((st) => [st.key, st.label] as [string, string])]}
            />
            <Dropdown
              label="Sort"
              value={s.sort}
              onChange={(v) => set("sort", v as Sort)}
              options={SORTS.map((o) => [o.key, o.label] as [string, string])}
            />
            {activeCount > 0 && (
              <button type="button" className={styles.clear} onClick={clearAll}>
                Clear
              </button>
            )}
          </div>
          <div className={styles.resultsBar}>
            <span className={styles.resultsCount}>
              {filtered.length} {filtered.length === 1 ? "claim" : "claims"}
            </span>
          </div>
          <ClaimTable rows={filtered} />
        </div>
      )}

      {/* A table of twelve columns has no phone form, so phones always get the list. */}
      <div className={styles.layout}>
        <aside className={styles.filters} aria-label="Filters">
          {search}
          {groups}
        </aside>

        <section>
          <div className={styles.phoneBar}>
            {search}
            <button type="button" className={styles.tool} onClick={() => sheetRef.current?.showModal()}>
              Filter{filterCount > 0 ? ` (${filterCount})` : ""}
            </button>
            {/* The phone's own picker, opened from a button that matches its neighbour. */}
            <span className={styles.tool}>
              <span aria-hidden="true">Sort</span>
              {sortSelect(styles.sortCover)}
            </span>
          </div>
          <div className={styles.resultsBar}>
            <span className={styles.resultsCount} role="status">
              {count} <span className={styles.sortedBy}>sorted by {SORTS.find((o) => o.key === s.sort)?.after}</span>
            </span>
            <label className={styles.sortLabel}>sorted by {sortSelect(styles.sortInline)}</label>
            {active.map((a) => (
              <button key={a.label} type="button" className={styles.active} onClick={a.clear} aria-label={`Remove filter ${a.label}`}>
                {a.label} <span aria-hidden="true">×</span>
              </button>
            ))}
            {active.length > 1 && (
              <button type="button" className={styles.clear} onClick={clearAll}>
                Clear all
              </button>
            )}
            <span className={styles.setting}>
              <GraphicsSetting />
            </span>
            <DepthButton />
          </div>
          {filtered.length === 0 && <p className={styles.empty}>Nothing matches those filters. Remove one to see more.</p>}
          <ol className={styles.list} ref={listRef} {...{ [DEPTH_AREA]: "" }}>
            {filtered.slice(0, s.shown).map((c) => (
              <li key={c.id}>
                <ClaimCard c={c} />
              </li>
            ))}
          </ol>
          {filtered.length > s.shown && (
            <button type="button" className={styles.more} onClick={() => setS((prev) => ({ ...prev, shown: prev.shown + PAGE }))}>
              Show {Math.min(PAGE, filtered.length - s.shown)} more of {filtered.length - s.shown}
            </button>
          )}
        </section>
      </div>

      <dialog
        ref={sheetRef}
        className={styles.sheet}
        aria-label="Filters"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={styles.sheetBody}>
          {groups}
          <GraphicsSetting />
        </div>
        <div className={styles.sheetFoot}>
          <button type="button" className={styles.sheetClear} onClick={clearAll} disabled={activeCount === 0}>
            Clear all
          </button>
          <button type="button" className={styles.sheetDone} onClick={() => sheetRef.current?.close()}>
            Show {count}
          </button>
        </div>
      </dialog>
    </main>
  );
}

const sentence = (label: string) => label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();

function Dropdown({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className={styles.dropdown}>
      <span className={styles.dropdownLabel}>{label}</span>
      <select className={styles.sort} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterGroup({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className={styles.group}>
      <div className={styles.groupLabel}>
        {hint ? (
          <Term tooltip={hint} className={styles.groupTerm}>
            {label}
          </Term>
        ) : (
          label
        )}
      </div>
      <div className={styles.chips}>{children}</div>
    </div>
  );
}

function Chip({ on, onClick, tip, count, children }: { on: boolean; onClick: () => void; tip?: string; count?: number; children: React.ReactNode }) {
  const btn = (
    <button type="button" className={`${styles.chip} ${on ? styles.chipOn : ""}`} onClick={onClick} aria-pressed={on}>
      <span>{children}</span>
      {count !== undefined && <span className={styles.chipCount}>{count}</span>}
    </button>
  );
  return tip ? (
    <span title={tip} className={styles.chipWrap}>
      {btn}
    </span>
  ) : (
    btn
  );
}

function ClaimTable({ rows }: { rows: ClaimListItem[] }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Claim</th>
            <th>Type</th>
            <th>Topics</th>
            <th>Evidence</th>
            <th className={styles.num}>For</th>
            <th className={styles.num}>Against</th>
            <th className={styles.num}>Used in</th>
            <th className={styles.num}>Raters</th>
            <th className={styles.num}>Agree</th>
            <th className={styles.num}>Well made</th>
            <th>Rates</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={12} className={styles.empty}>
                Nothing matches those filters. Loosen one.
              </td>
            </tr>
          )}
          {rows.map((c) => {
            const tag = ratingTag(c);
            const few = c.raterCount < MIN_RATERS;
            const status = [
              c.isRoot ? "Debate" : null,
              c.isTurningPoint ? "Question" : null,
              c.contestedAt ? "Contested" : null,
              showTurnsOn(c) ? "Live question" : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <tr key={c.id}>
                <td className={styles.tdTitle}>
                  <Link href={`/claim/${c.slug}`}>{c.title}</Link>
                </td>
                <td>
                  <TypeBadge type={c.type} />
                </td>
                <td className={styles.tdTags}>
                  {c.tags.map((t) => (
                    <TagBadge tag={t} key={t} />
                  ))}
                </td>
                <td>
                  <EvidenceBadge evidenceStrength={c.evidenceStrength} />
                </td>
                <td className={styles.num} style={{ color: "var(--supports-ink)" }}>
                  {c.supportsCount}
                </td>
                <td className={styles.num} style={{ color: "var(--contradicts-ink)" }}>
                  {c.contradictsCount}
                </td>
                <td className={styles.num}>{c.usedInCount}</td>
                <td className={styles.num}>{c.raterCount}</td>
                <td className={styles.num}>
                  <ResultsGate claimId={c.id} raters={c.raterCount} instead={few ? "—" : "Hidden"}>
                    {c.agreePct}%
                  </ResultsGate>
                </td>
                <td className={styles.num}>
                  <ResultsGate claimId={c.id} raters={c.raterCount} instead={few ? "—" : "Hidden"}>
                    {c.wellConstructedPct}%
                  </ResultsGate>
                </td>
                <td>
                  <ResultsGate claimId={c.id} raters={c.raterCount} instead={few ? tag.label : "Hidden"}>
                    <span title={tag.meaning} className={styles.quadrant}>
                      {tag.label}
                    </span>
                  </ResultsGate>
                </td>
                <td className={styles.tdStatus}>{status || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
