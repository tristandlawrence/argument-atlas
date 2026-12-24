"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { DEPTH_AREA, useDepthSwipe } from "@/lib/depth";
import { useIsNarrow } from "@/lib/useIsNarrow";
import { DepthButton } from "./DepthButton";
import styles from "./ListCarousel.module.css";

export type Slide = { key: string; title: string; blurb: string; count: number; more: string | null; cards: ReactNode };

const SWIPE = 50;
/** One trackpad swipe sends events for about this long, and should turn one page. */
const WHEEL_REST = 500;

// The open list lives in the URL, so going back from a claim returns to it.
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("popstate", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("popstate", fn);
  };
};
const readKey = () => new URLSearchParams(window.location.search).get("list") ?? "";

/**
 * The front page's lists, one at a time, with the edges of the next and previous always showing. It goes round
 * in a loop. It never turns by itself: a list that moves while it is being read is worse than one that waits.
 */
export function ListCarousel({ slides }: { slides: Slide[] }) {
  const key = useSyncExternalStore(subscribe, readKey, () => "");
  const active = Math.max(
    0,
    slides.findIndex((s) => s.key === key),
  );
  const n = slides.length;

  function go(i: number) {
    const next = (i + n) % n;
    window.history.replaceState(null, "", next === 0 ? window.location.pathname : `?list=${slides[next].key}`);
    listeners.forEach((fn) => fn());
  }

  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = tabsRef.current;
    const tab = strip?.children[active] as HTMLElement | undefined;
    if (strip && tab) strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  function onTabKey(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(active + step);
    (tabsRef.current?.children[(active + step + n) % n] as HTMLElement).focus({ preventScroll: true });
  }

  const narrow = useIsNarrow();
  // Touch: the page keeps vertical scrolling, and sideways movement comes here.
  const start = useRef<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const touch = {
    onPointerDown(e: PointerEvent) {
      // On a phone a swipe on the cards opens their detail; the space above them still turns the list.
      if (narrow && (e.target as Element).closest(`[${DEPTH_AREA}]`)) return;
      if (e.pointerType !== "mouse" && e.isPrimary) start.current = e.clientX;
    },
    onPointerMove(e: PointerEvent) {
      if (start.current !== null && e.isPrimary) setDrag(e.clientX - start.current);
    },
    onPointerUp(e: PointerEvent) {
      if (start.current === null || !e.isPrimary) return;
      const moved = e.clientX - start.current;
      start.current = null;
      setDrag(null);
      if (Math.abs(moved) > SWIPE) go(active + (moved < 0 ? 1 : -1));
    },
    onPointerCancel() {
      start.current = null;
      setDrag(null);
    },
  };

  // Trackpads: a sideways swipe turns the page rather than going back in the browser.
  const stageRef = useRef<HTMLDivElement>(null);
  useDepthSwipe(stageRef);
  const turn = useRef<(step: number) => void>(() => {});
  useEffect(() => {
    turn.current = (step) => go(active + step);
  });
  useEffect(() => {
    const stage = stageRef.current!;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (Math.abs(e.deltaX) < 12 || e.timeStamp - last < WHEEL_REST) return;
      last = e.timeStamp;
      turn.current(Math.sign(e.deltaX));
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <section className={styles.carousel} aria-label="Lists">
      <div className={styles.bar}>
        <button type="button" className={styles.arrow} onClick={() => go(active - 1)} aria-label="Previous list">
          ←
        </button>
        <div className={styles.tabs} role="tablist" aria-label="Lists" ref={tabsRef} onKeyDown={onTabKey}>
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              id={`tab-${s.key}`}
              aria-controls={`list-${s.key}`}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              className={styles.tab}
              onClick={() => go(i)}
            >
              {s.title} <span>{s.count}</span>
            </button>
          ))}
        </div>
        <button type="button" className={styles.arrow} onClick={() => go(active + 1)} aria-label="Next list">
          →
        </button>
      </div>

      {/* The lists to either side are inert, so a click on one lands on the stage behind it. */}
      <div
        className={styles.stage}
        ref={stageRef}
        {...touch}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const open = e.currentTarget.querySelector("[data-open]")!.getBoundingClientRect();
          if (e.clientX < open.left) go(active - 1);
          if (e.clientX > open.right) go(active + 1);
        }}
      >
        {slides.map((s, i) => {
          // How many places from the open list, going whichever way round is shorter.
          const ahead = (i - active + n) % n;
          const place = ahead > n / 2 ? ahead - n : ahead;
          return (
            <div
              key={s.key}
              className={styles.slide}
              data-open={place === 0 || undefined}
              data-far={Math.abs(place) > 1 || undefined}
              data-dragging={drag !== null || undefined}
              style={{ "--place": place, "--drag": `${drag ?? 0}px` } as CSSProperties}
            >
              <div role="tabpanel" id={`list-${s.key}`} aria-labelledby={`tab-${s.key}`} inert={place !== 0}>
                <div className={styles.intro}>
                  <p className={styles.blurb}>{s.blurb}</p>
                  <DepthButton />
                </div>
                <div className={styles.cards} {...{ [DEPTH_AREA]: "" }}>
                  {s.cards}
                </div>
                {s.more && (
                  <Link href={s.more} scroll={false} className={styles.more}>
                    See more like this
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
