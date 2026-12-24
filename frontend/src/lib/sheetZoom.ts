/** Where a sheet rests. A debate: 1 supports, 0 both, -1 contradicts. A list of claims: 0 summary, -1 detail. */
export type ZoomStop = -1 | 0 | 1;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const toStop = (n: number) => clamp(Math.round(n), -1, 1) as ZoomStop;

/** A card and the point on it, from 0 at the top to 1 at the bottom, that keeps its height on screen. */
type Anchor = { el: HTMLElement; at: number };

/** Widths shared with WeighingSheet.module.css: the gap between sides and the folded side's edge. */
const GAP = 8;
const EDGE = 36;

type Options = {
  /** Where to begin. */
  start?: ZoomStop;
  /** The furthest stop to the right: a list has nothing on that side. */
  max?: 0 | 1;
  /** Only drags that begin inside this count. */
  within?: string;
  /** How far a finger travels between stops, given the sheet's width. */
  span?: (width: number) => number;
  /** Whether to sway once, to show that it moves. */
  sway?: boolean;
};

/**
 * Drives a phone sheet between its stops: a debate's two sides, or a list's
 * summary and detail. It writes a single custom property, --p, from 1 to -1; the stylesheet turns
 * that into every width, height and opacity, so a drag never re-renders React.
 */
export class SheetZoom {
  stop: ZoomStop;
  private dragged = false;
  private p = 0;
  private frame = 0;
  private nudgeTimer = 0;
  private drag: { id: number; x: number; y: number; from: number; active: boolean; anchor: Anchor | null; lastX: number; lastT: number; velocity: number } | null = null;
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private listeners = new AbortController();
  private seen: IntersectionObserver;

  constructor(
    private el: HTMLElement,
    private onStop: (stop: ZoomStop) => void,
    private options: Options = {},
  ) {
    this.stop = options.start ?? 0;
    this.set(this.stop);
    const { signal } = this.listeners;
    el.addEventListener("pointerdown", this.down, { signal });
    el.addEventListener("pointermove", this.move, { signal });
    el.addEventListener("pointerup", this.up, { signal });
    el.addEventListener("pointercancel", this.up, { signal });
    // The click that ends a drag is not a tap on whatever was under the finger.
    el.addEventListener(
      "click",
      (e) => {
        if (!this.dragged) return;
        this.dragged = false;
        e.preventDefault();
        e.stopPropagation();
      },
      { signal, capture: true },
    );
    // Sway once when the sheet first comes into view, to show that it moves.
    this.seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.seen.disconnect();
        this.nudgeTimer = window.setTimeout(this.nudge, 500);
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    if (options.sway ?? true) this.seen.observe(el);
  }

  destroy() {
    this.listeners.abort();
    this.seen.disconnect();
    window.clearTimeout(this.nudgeTimer);
    cancelAnimationFrame(this.frame);
  }

  /** A tap: open `side`, or go back to both when a side is already open. */
  toggle(side: ZoomStop, y: number) {
    const stop = this.stop === 0 ? side : 0;
    this.go(stop, this.anchorAt(y, this.stop || stop), 0);
  }

  /** Move to a stop on a spring. */
  private go(stop: ZoomStop, anchor: Anchor | null, velocity: number) {
    this.interrupt();
    if (stop !== this.stop) {
      this.stop = stop;
      this.onStop(stop);
    }
    if (this.calm.matches) {
      this.keep(anchor, () => this.set(stop));
      return;
    }
    let v = velocity;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0, now - last) / 1000) / 4;
      last = now;
      let p = this.p;
      for (let i = 0; i < 4; i++) {
        v += (-260 * (p - stop) - 27 * v) * dt;
        p += v * dt;
      }
      const done = Math.abs(p - stop) < 0.002 && Math.abs(v) < 0.02;
      this.keep(anchor, () => this.set(done ? stop : p));
      if (!done) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  private set(p: number) {
    this.p = p;
    this.el.style.setProperty("--p", p.toFixed(4));
  }

  private interrupt() {
    window.clearTimeout(this.nudgeTimer);
    cancelAnimationFrame(this.frame);
  }

  /**
   * The card to hold still, on `side` if given: the one at height `y`, or the
   * nearest. Opening holds its top edge, so the title stays in view. Closing
   * holds the point at `y`, so a tall card shrinks to where the reader is.
   */
  private anchorAt(y: number, side: ZoomStop): Anchor | null {
    let best: Anchor | null = null;
    let nearest = Infinity;
    for (const el of this.el.querySelectorAll<HTMLElement>("[data-stop]")) {
      if (el.closest("[inert]")) continue;
      if (side !== 0 && Number(el.dataset.stop) !== side) continue;
      const { top, bottom, height } = el.getBoundingClientRect();
      const distance = Math.max(top - y, y - bottom, 0);
      if (distance >= nearest) continue;
      nearest = distance;
      best = { el, at: this.stop === 0 ? 0 : clamp((y - top) / height, 0, 1) };
    }
    return best;
  }

  /** Cards change height as the sheet zooms; scroll by the difference so the anchor stays put. */
  private keep(anchor: Anchor | null, change: () => void) {
    if (!anchor?.el.isConnected) return change();
    const y = () => {
      const { top, height } = anchor.el.getBoundingClientRect();
      return top + anchor.at * height;
    };
    const before = y();
    change();
    window.scrollBy({ top: y() - before, behavior: "instant" });
  }

  private nudge = () => {
    if (this.calm.matches || this.stop !== 0 || this.drag) return;
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) / 1100;
      const sway = 0.16 * Math.sin(Math.max(0, t) * Math.PI * 2) * (1 - t * 0.3);
      this.set(t >= 1 ? 0 : this.options.max === 0 ? -Math.abs(sway) : sway);
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  };

  private down = (e: PointerEvent) => {
    this.dragged = false;
    if (e.button !== 0 || this.drag) return;
    if (this.options.within && !(e.target as Element).closest(this.options.within)) return;
    // From both sides, hold the card that was touched; otherwise one on the open side.
    const touched = Number((e.target as Element).closest<HTMLElement>("[data-stop]")?.dataset.stop ?? 0) as ZoomStop;
    const anchor = this.anchorAt(e.clientY, this.stop || touched);
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: this.p, active: false, anchor, lastX: e.clientX, lastT: e.timeStamp, velocity: 0 };
  };

  private move = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
      const dx = Math.abs(e.clientX - d.x);
      if (dx < 8 || dx < Math.abs(e.clientY - d.y) * 1.2) return;
      this.interrupt();
      this.el.setPointerCapture(e.pointerId);
      this.dragged = d.active = true;
      d.x = d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      d.from = this.p;
      return;
    }
    // One stop is the distance the seam travels, so it stays under the finger.
    const span = this.options.span?.(this.el.clientWidth) ?? (this.el.clientWidth - GAP) / 2 - EDGE;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) {
      d.velocity = 0.6 * d.velocity + (0.4 * (e.clientX - d.lastX)) / span / (dt / 1000);
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
    }
    const raw = d.from + (e.clientX - d.x) / span;
    const held = clamp(raw, Math.max(-1, this.stop - 1), Math.min(this.options.max ?? 1, this.stop + 1));
    this.keep(d.anchor, () => this.set(held + (raw - held) * 0.12));
  };

  private up = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.active) return;
    // A touch drag ends without a click, and must not swallow a later one.
    window.setTimeout(() => (this.dragged = false), 50);
    const travelled = this.p + d.velocity * 0.12 - this.stop;
    // One stop per swipe, so a hard flick never skips past the view of both sides.
    const next = Math.abs(travelled) > 0.35 ? toStop(this.stop + Math.sign(travelled)) : this.stop;
    this.go(next > (this.options.max ?? 1) ? this.stop : next, d.anchor, clamp(d.velocity, -8, 8));
  };
}
