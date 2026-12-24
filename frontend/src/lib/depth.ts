"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { SheetZoom } from "./sheetZoom";
import { useIsNarrow } from "./useIsNarrow";

/**
 * How much each claim card says on a phone. Like the theme, the attribute on <html> is the state: it is set before
 * first paint in layout.tsx, and one choice covers every list.
 */
export type Depth = "summary" | "detail";

/** Marks the part of a page where a sideways swipe changes the depth. */
export const DEPTH_AREA = "data-depth-area";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const read = (): Depth => (document.documentElement.dataset.depth === "detail" ? "detail" : "summary");

export function setDepth(next: Depth) {
  document.documentElement.dataset.depth = next;
  try {
    localStorage.setItem("depth", next);
  } catch {
    // Storage can be blocked; the choice still holds for this page.
  }
  listeners.forEach((fn) => fn());
}

export const useDepth = () => useSyncExternalStore(subscribe, read, () => "summary" as Depth);

/** On phones, lets a swipe on the cards inside `ref` move every one of them between summary and detail. */
export function useDepthSwipe(ref: RefObject<HTMLElement | null>) {
  const narrow = useIsNarrow();
  useEffect(() => {
    if (!narrow) return;
    const zoom = new SheetZoom(ref.current!, (stop) => setDepth(stop === 0 ? "summary" : "detail"), {
      start: read() === "detail" ? -1 : 0,
      max: 0,
      within: `[${DEPTH_AREA}]`,
      span: (width) => width * 0.5,
      // Someone who has chosen before knows.
      // The edge of the detail already shows, so nothing has to move to say there is more.
      sway: false,
    });
    const follow = subscribe(() => {
      if ((zoom.stop === 0) !== (read() === "summary")) zoom.toggle(-1, 140);
    });
    return () => {
      follow();
      zoom.destroy();
    };
  }, [narrow, ref]);
}
