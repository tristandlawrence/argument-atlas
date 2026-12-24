import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

export type View = { k: number; x: number; y: number };
type Size = { w: number; h: number };

const HOME: View = { k: 1, x: 0, y: 0 };
const MAX_ZOOM = 6;
const TAP_SLOP = 6;

/** Keeps the map on the canvas, with some slack so anything can be brought clear of the details panel. */
function clamp(v: View, size: Size): View {
  const k = Math.min(MAX_ZOOM, Math.max(1, v.k));
  const slack = k > 1 ? 0.5 : 0;
  const axis = (value: number, length: number) => Math.min(length * slack, Math.max(length - length * k - length * slack, value));
  return { k, x: axis(v.x, size.w), y: axis(v.y, size.h) };
}

function zoomAt(v: View, factor: number, px: number, py: number): View {
  const k = Math.min(MAX_ZOOM, Math.max(1, v.k * factor));
  return { k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k };
}

/** Drag to pan, pinch or wheel to zoom, and glide to a place. A press that doesn't move is a tap. */
export function usePanZoom(ref: RefObject<HTMLElement | null>, size: Size | null, onTap: (x: number, y: number) => void) {
  const [view, setView] = useState<View>(HOME);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const travelled = useRef(0);
  const frame = useRef(0);

  const stop = () => cancelAnimationFrame(frame.current);
  useEffect(() => stop, []);

  const glide = useCallback(
    (to: View) => {
      if (!size) return;
      stop();
      const target = clamp(to, size);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setView(target);
        return;
      }
      let from: View | null = null;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 320));
        const e = 1 - (1 - t) ** 3;
        setView((v) => {
          from ??= v;
          return { k: from.k + (target.k - from.k) * e, x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e };
        });
        if (t < 1) frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [size],
  );

  // React's wheel listener is passive, and this one has to stop the page scrolling.
  useEffect(() => {
    const el = ref.current;
    if (!el || !size) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stop();
      const box = el.getBoundingClientRect();
      setView((v) => clamp(zoomAt(v, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX - box.left, e.clientY - box.top), size));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref, size]);

  const local = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      stop();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (pointers.current.size === 0) travelled.current = 0;
      else travelled.current = Infinity;
      pointers.current.set(e.pointerId, local(e));
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const before = pointers.current.get(e.pointerId);
      if (!before || !size) return;
      const now = local(e);
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
      pointers.current.set(e.pointerId, now);
      travelled.current += Math.hypot(now.x - before.x, now.y - before.y);
      if (travelled.current < TAP_SLOP) return;
      if (!other) {
        setView((v) => clamp({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }, size));
        return;
      }
      const spread = (p: { x: number; y: number }) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
      const mid = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      const moved = { x: (now.x - before.x) / 2, y: (now.y - before.y) / 2 };
      setView((v) => clamp(zoomAt({ ...v, x: v.x + moved.x, y: v.y + moved.y }, spread(now) / spread(before), mid.x, mid.y), size));
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const last = pointers.current.get(e.pointerId);
      pointers.current.delete(e.pointerId);
      if (last && travelled.current < TAP_SLOP) onTap(last.x, last.y);
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      pointers.current.delete(e.pointerId);
    },
  };

  const zoomBy = (factor: number) => size && glide(zoomAt(view, factor, size.w / 2, size.h / 2));
  return { view, glide, zoomBy, reset: () => glide(HOME), handlers };
}
