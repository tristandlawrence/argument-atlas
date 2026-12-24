import type { Position, Voice } from "@/lib/types";
import styles from "./TwoAxisPlot.module.css";

const STANCE_LABEL: Record<Voice["stance"], string> = { SUPPORTS: "for", CONTRADICTS: "against", MIXED: "mixed" };

/** Drawing sizes: "card" is wide, to sit in a claim card; "mini" goes beside a hover card's score bars. */
const SHAPE = {
  // The full graph names its corners, so people stay clear of the top and bottom edges.
  full: { w: 300, h: 300, dot: 5, clear: 20 },
  card: { w: 300, h: 140, dot: 4, clear: 0 },
  mini: { w: 100, h: 100, dot: 4, clear: 0 },
};
const STEPS = 5;

/**
 * Everyone who rated a claim, placed by their two answers: agreement across, how well made it is up. Each answer has
 * five steps, so people who gave the same pair gather around the same point.
 */
export function TwoAxisPlot({
  positions,
  voices = [],
  variant = "full",
  compelling = false,
}: {
  positions: Position[];
  /** Rated voices appear as rings at their aggregate position. Full variant only. */
  voices?: Voice[];
  variant?: "mini" | "card" | "full";
  /** Names the top-right corner "Compelling", which a claim has to earn; each dot there is only one persuaded rater. */
  compelling?: boolean;
}) {
  const { w, h, dot, clear } = SHAPE[variant];
  const placed = variant === "full" ? voices.filter((v) => v.plot) : [];
  const total = positions.reduce((n, p) => n + p.count, 0);
  const share = (side: (agree: number) => boolean) =>
    Math.round((positions.filter((p) => side(p.agree)).reduce((n, p) => n + p.count, 0) / Math.max(1, total)) * 100);

  // The largest gathering has to fit its step, and every dot is the same size, so one scale covers them all.
  const step = { x: w / STEPS, y: (h - clear * 2) / STEPS };
  const reach = Math.max(...positions.flatMap((p) => gather(p.count).map(({ x, y }) => Math.hypot(x, y) + 1)), 1) * dot;
  const r = dot * Math.min(1, Math.min(step.x, step.y) / 2 / reach);

  return (
    <div className={styles.wrap}>
      {variant === "full" && (
        <div className={styles.axisLabel}>
          <span className={styles.axisLabelText}>POORLY MADE &nbsp;→&nbsp; WELL MADE</span>
        </div>
      )}
      <div className={styles.plotColumn}>
        {variant === "card" && <div className={styles.edge}>Well made</div>}
        <div className={styles.plot} style={{ aspectRatio: `${w} / ${h}` }}>
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className={styles.drawing}
            role="img"
            aria-label={`${total} raters: ${share((a) => a >= 4)}% agree, ${share((a) => a <= 2)}% disagree`}
          >
            <rect width={w / 2} height={h} className={styles.disagree} />
            <rect x={w / 2} width={w / 2} height={h} className={styles.agree} />
            <path d={`M${w / 2} 0V${h}M0 ${h / 2}H${w}`} className={styles.axes} />
            {positions.flatMap((p) =>
              gather(p.count).map(({ x, y }, i) => (
                <circle
                  key={`${p.agree}${p.well}${i}`}
                  cx={round((p.agree - 0.5) * step.x + x * r)}
                  cy={round(h - clear - (p.well - 0.5) * step.y + y * r)}
                  r={round(r)}
                  className={styles.dot}
                />
              )),
            )}
          </svg>
          {variant === "full" && (
            <>
              <span className={`${styles.corner} ${styles.cornerTL}`}>STEELMAN</span>
              <span className={`${styles.corner} ${styles.cornerTR}`}>{compelling ? "COMPELLING" : "PERSUADED"}</span>
              <span className={`${styles.corner} ${styles.cornerBL}`}>WEAK</span>
              <span className={`${styles.corner} ${styles.cornerBR}`}>PARTISAN</span>
            </>
          )}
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
        {variant === "card" && (
          <div className={styles.shares}>
            <span className={styles.disagreeInk}>{share((a) => a <= 2)}% disagree</span>
            <span className={styles.edge}>Poorly made</span>
            <span className={styles.agreeInk}>{share((a) => a >= 4)}% agree</span>
          </div>
        )}
        {variant === "full" && (
          <div className={styles.footerAxis}>
            <span>DISAGREE</span>
            {placed.length > 0 && <span className={styles.footerNote}>○ rated voices</span>}
            <span>AGREE</span>
          </div>
        )}
      </div>
    </div>
  );
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Places for people who gave the same answers, in dot radiuses around their middle: a sunflower, so any number fits evenly. */
function gather(n: number) {
  const seeds = Array.from({ length: n }, (_, i) => ({ x: 2.3 * Math.sqrt(i) * Math.cos(i * GOLDEN), y: 2.3 * Math.sqrt(i) * Math.sin(i * GOLDEN) }));
  const middle = { x: seeds.reduce((t, p) => t + p.x, 0) / n, y: seeds.reduce((t, p) => t + p.y, 0) / n };
  return seeds.map((p) => ({ x: p.x - middle.x, y: p.y - middle.y }));
}

const round = (n: number) => Math.round(n * 100) / 100;
