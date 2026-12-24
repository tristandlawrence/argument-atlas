import type { Position, Voice } from "@/lib/types";
import { QUADRANT_COPY } from "@/lib/copy";
import { Term } from "./Term";
import styles from "./TwoAxisPlot.module.css";

const STANCE_LABEL: Record<Voice["stance"], string> = { SUPPORTS: "for", CONTRADICTS: "against", MIXED: "mixed" };

const STEPS = 5;

/**
 * Everyone who rated a claim, placed by their two answers: agreement across, how well made it is up. Each answer has
 * five steps, so people who gave the same pair gather around the same point. It is always square, and as wide as its
 * container; the axes are labelled by whatever holds it.
 */
export function TwoAxisPlot({
  positions,
  voices = [],
  variant = "full",
}: {
  positions: Position[];
  /** Rated voices appear as rings at their aggregate position. Full variant only. */
  voices?: Voice[];
  /** "full" names the quarters, above and below the graph so no one's dot is hidden; "mini" is for places with no room to. */
  variant?: "mini" | "full";
}) {
  const [size, dot] = variant === "full" ? [240, 4.5] : [100, 5];
  const placed = variant === "full" ? voices.filter((v) => v.plot) : [];
  const total = positions.reduce((n, p) => n + p.count, 0);
  const share = (side: (agree: number) => boolean) =>
    Math.round((positions.filter((p) => side(p.agree)).reduce((n, p) => n + p.count, 0) / Math.max(1, total)) * 100);

  // The largest gathering has to fit its step, and every dot is the same size, so one scale covers them all.
  const step = size / STEPS;
  const reach = Math.max(...positions.flatMap((p) => gather(p.count).map(({ x, y }) => Math.hypot(x, y) + 1)), 1) * dot;
  const r = dot * Math.min(1, step / 2 / reach);

  return (
    <div className={styles.plot} data-variant={variant}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className={styles.drawing}
        role="img"
        aria-label={total === 0 ? "No ratings shown" : `${total} raters: ${share((a) => a >= 4)}% agree, ${share((a) => a <= 2)}% disagree`}
      >
        <rect width={size / 2} height={size} className={styles.disagree} />
        <rect x={size / 2} width={size / 2} height={size} className={styles.agree} />
        <path d={`M${size / 2} 0V${size}M0 ${size / 2}H${size}`} className={styles.axes} />
        {positions.flatMap((p) =>
          gather(p.count).map(({ x, y }, i) => (
            <circle
              key={`${p.agree}${p.well}${i}`}
              cx={round((p.agree - 0.5) * step + x * r)}
              cy={round(size - (p.well - 0.5) * step + y * r)}
              r={round(r)}
              className={styles.dot}
            />
          )),
        )}
      </svg>
      {variant === "full" &&
        CORNERS.map(({ quadrant, at, ...tip }) => (
          <span key={quadrant} className={`${styles.corner} ${at}`}>
            <Term tooltip={QUADRANT_COPY[quadrant]} {...tip}>
              {quadrant}
            </Term>
          </span>
        ))}
      <div className={styles.rings}>
        {placed.map((v) => {
          const { left, top } = v.plot!;
          return (
            <a
              key={v.id}
              href={v.url}
              data-preview-voice={v.id}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.voiceRing}
              data-stance={v.stance}
              style={{ left: `${left}%`, top: `${top}%` }}
              aria-label={`${v.title} — ${v.outlet}, argues ${STANCE_LABEL[v.stance]}`}
            >
              <span
                className={`${styles.voiceTip} ${top < 50 ? styles.voiceTipBelow : styles.voiceTipAbove} ${left < 50 ? styles.voiceTipRight : styles.voiceTipLeft}`}
              >
                <span className={styles.voiceTipTitle}>{v.title}</span>
                <span className={styles.voiceTipMeta}>
                  {v.outlet} · argues {STANCE_LABEL[v.stance]} · {v.raterCount} {v.raterCount === 1 ? "rater" : "raters"}
                </span>
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

const CORNERS = [
  { quadrant: "STEELMAN", at: styles.cornerTL, placement: "below", align: "start" },
  { quadrant: "COMPELLING", at: styles.cornerTR, placement: "below", align: "end" },
  { quadrant: "WEAK", at: styles.cornerBL, placement: "above", align: "start" },
  { quadrant: "PARTISAN", at: styles.cornerBR, placement: "above", align: "end" },
] as const;

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Places for people who gave the same answers, in dot radiuses around their middle: a sunflower, so any number fits evenly. */
function gather(n: number) {
  const seeds = Array.from({ length: n }, (_, i) => ({ x: 2.3 * Math.sqrt(i) * Math.cos(i * GOLDEN), y: 2.3 * Math.sqrt(i) * Math.sin(i * GOLDEN) }));
  const middle = { x: seeds.reduce((t, p) => t + p.x, 0) / n, y: seeds.reduce((t, p) => t + p.y, 0) / n };
  return seeds.map((p) => ({ x: p.x - middle.x, y: p.y - middle.y }));
}

const round = (n: number) => Math.round(n * 100) / 100;
