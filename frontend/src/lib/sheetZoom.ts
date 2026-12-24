/** Which side the phone sheet is showing: 1 supports, 0 both, -1 contradicts. */
export type ZoomStop = -1 | 0 | 1;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const toStop = (n: number) => clamp(Math.round(n), -1, 1) as ZoomStop;

/** Widths shared with WeighingSheet.module.css: the gap between sides and the folded side's edge. */
const GAP = 8;
const EDGE = 36;

/**
 * Drives the phone weighing sheet between "both sides" and one side in full.
 * It writes a single custom property, --p, from 1 to -1; the stylesheet turns
 * that into every width, height and opacity, so a drag never re-renders React.
 */
export class SheetZoom {
  stop: ZoomStop = 0;
  /** True from the end of a drag until the click it causes has been ignored. */
  dragged = false;
  private p = 0;
  private frame = 0;
  private nudgeTimer = 0;
  private drag: { id: number; x: number; y: number; from: number; active: boolean; anchor: Element | null; lastX: number; lastT: number; velocity: number } | null = null;
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private listeners = new AbortController();
  private seen: IntersectionObserver;

  constructor(
    private el: HTMLElement,
    private onStop: (stop: ZoomStop) => void,
  ) {
    const { signal } = this.listeners;
    el.addEventListener("pointerdown", this.down, { signal });
    el.addEventListener("pointermove", this.move, { signal });
    el.addEventListener("pointerup", this.up, { signal });
    el.addEventListener("pointercancel", this.up, { signal });
    // Sway once when the sheet first comes into view, to show that it moves.
    this.seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.seen.disconnect();
        this.nudgeTimer = window.setTimeout(this.nudge, 500);
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    this.seen.observe(el);
  }

  destroy() {
    this.listeners.abort();
    this.seen.disconnect();
    window.clearTimeout(this.nudgeTimer);
    cancelAnimationFrame(this.frame);
  }

  /** Move to a stop on a spring, keeping `anchor` at the same height on screen. */
  go(stop: ZoomStop, anchor: Element | null = null, velocity = 0) {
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

  /** Cards above change height as the sheet zooms; scroll by the difference so the anchor stays put. */
  private keep(anchor: Element | null, change: () => void) {
    if (!anchor?.isConnected) return change();
    const before = anchor.getBoundingClientRect().top;
    change();
    window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: "instant" });
  }

  private nudge = () => {
    if (this.calm.matches || this.stop !== 0 || this.drag) return;
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) / 1100;
      this.set(t >= 1 ? 0 : 0.16 * Math.sin(Math.max(0, t) * Math.PI * 2) * (1 - t * 0.3));
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  };

  private down = (e: PointerEvent) => {
    this.dragged = false;
    if (e.button !== 0 || this.drag) return;
    const anchor = (e.target as Element).closest("[data-anchor]");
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
    const span = (this.el.clientWidth - GAP) / 2 - EDGE;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) {
      d.velocity = 0.6 * d.velocity + (0.4 * (e.clientX - d.lastX)) / span / (dt / 1000);
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
    }
    const raw = d.from + (e.clientX - d.x) / span;
    const held = clamp(raw, Math.max(-1, this.stop - 1), Math.min(1, this.stop + 1));
    this.keep(d.anchor, () => this.set(held + (raw - held) * 0.12));
  };

  private up = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.active) return;
    const travelled = this.p + d.velocity * 0.12 - this.stop;
    // One stop per swipe, so a hard flick never skips past the view of both sides.
    this.go(Math.abs(travelled) > 0.35 ? toStop(this.stop + Math.sign(travelled)) : this.stop, d.anchor, clamp(d.velocity, -8, 8));
  };
}
