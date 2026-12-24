import { VALUES, VALUE_LABELS, type ValueId } from "./valueLabels";

/**
 * Estimates someone's values from their own ratings, and nothing else: no other rater, no demographic.
 *
 * Each rating is modelled as a general readiness to agree, plus how strongly the person holds each value times how far
 * the claim pulls on it (Bayesian linear regression). It starts from no lean at all, so a few ratings move it a little
 * and the uncertainty is known. It runs in the reader's browser, so the result never leaves it.
 */

export type Rating = { slug: string; agree: number; well: number };

/** Ratings needed before a value is estimated. */
export const ENOUGH = 3;

// How many standard deviations wide the shown range is, each way. Someone with no lean at all is told they have one
// fewer than one time in ten at this width, and one time in five at a width of 1.
const WIDTH = 1.5;

const NOISE = 1;
// How much people differ, on the -2 to 2 scale of a rating: first in readiness to agree, then in each value.
const PRIOR = [0.25, ...VALUES.map(() => 1)];

const row = (slug: string) => [1, ...VALUES.map((v) => VALUE_LABELS[slug]?.pull[v.id] ?? 0)];
const centred = (r: Rating) => r.agree - 3;
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);

/** Inverts a small, positive definite matrix by Gauss-Jordan elimination. */
function invert(m: number[][]) {
  const n = m.length;
  const a = m.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    const pivot = a[c][c];
    a[c] = a[c].map((x) => x / pivot);
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const by = a[r][c];
      a[r] = a[r].map((x, j) => x - by * a[c][j]);
    }
  }
  return a.map((r) => r.slice(n));
}

function fit(ratings: Rating[]) {
  const precision = PRIOR.map((p, i) => PRIOR.map((_, j) => (i === j ? 1 / p : 0)));
  const pull = PRIOR.map(() => 0);
  for (const r of ratings) {
    const x = row(r.slug);
    x.forEach((xi, i) => {
      pull[i] += (xi * centred(r)) / NOISE;
      x.forEach((xj, j) => (precision[i][j] += (xi * xj) / NOISE));
    });
  }
  const covariance = invert(precision);
  return { mean: covariance.map((r) => dot(r, pull)), covariance };
}

export type Reason = Rating & { towards: "low" | "high" | null };

export type ValueEstimate = {
  id: ValueId;
  reasons: Reason[];
  debates: string[];
  /** Null until there are enough ratings. Positions run from -1 (low end) to 1 (high end). */
  at: { mean: number; from: number; to: number } | null;
  /** Which end the estimate leans to, or null when it could be either. */
  lean: "low" | "high" | null;
};

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

export function estimateValues(ratings: Rating[]): ValueEstimate[] {
  const labelled = ratings.filter((r) => VALUE_LABELS[r.slug]);
  const { mean, covariance } = fit(labelled);
  return VALUES.map(({ id }, i) => {
    const relevant = labelled.filter((r) => VALUE_LABELS[r.slug].pull[id] !== undefined);
    const m = mean[i + 1];
    const spread = WIDTH * Math.sqrt(covariance[i + 1][i + 1]);
    const enough = relevant.length >= ENOUGH;
    return {
      id,
      reasons: relevant.map((r) => {
        const direction = centred(r) * VALUE_LABELS[r.slug].pull[id]!;
        return { ...r, towards: direction === 0 ? null : direction < 0 ? "low" : "high" };
      }),
      debates: [...new Set(relevant.map((r) => VALUE_LABELS[r.slug].debate))],
      at: enough ? { mean: clamp(m / 2), from: clamp((m - spread) / 2), to: clamp((m + spread) / 2) } : null,
      lean: !enough || Math.abs(m) <= spread ? null : m < 0 ? "low" : "high",
    };
  });
}

export type Check = {
  /** Ratings the check could be made on: labelled claims the person took a side on. */
  tested: number;
  right: number;
  /** How many the same person's more common answer would have got right, with no estimate at all. */
  baseline: number;
  /** Ratings that went against the rest, furthest first. */
  surprises: Rating[];
};

/** Hides each rating in turn and guesses it from the others, to show how far the estimate can be trusted. */
export function checkEstimate(ratings: Rating[]): Check {
  const labelled = ratings.filter((r) => VALUE_LABELS[r.slug]);
  const guesses = labelled
    .filter((r) => centred(r) !== 0)
    .map((r) => {
      const others = labelled.filter((o) => o !== r);
      const { mean } = fit(others);
      const usual = others.reduce((sum, o) => sum + Math.sign(centred(o)), 0) >= 0 ? 1 : -1;
      return { r, side: Math.sign(centred(r)), guess: dot(row(r.slug), mean), usual };
    });
  const isRight = (g: (typeof guesses)[number]) => Math.sign(g.guess) === g.side;
  return {
    tested: guesses.length,
    right: guesses.filter(isRight).length,
    baseline: guesses.filter((g) => g.usual === g.side).length,
    surprises: guesses
      .filter((g) => !isRight(g) && Math.abs(g.guess) >= 0.25)
      .sort((a, b) => Math.abs(centred(b.r) - b.guess) - Math.abs(centred(a.r) - a.guess))
      .slice(0, 3)
      .map((g) => g.r),
  };
}

/** The unrated claims that would settle the most, which is where the estimate is least sure of the answer. */
export function mostTelling(ratings: Rating[], slugs: string[], count = 3): string[] {
  const chosen: string[] = [];
  const known = ratings.filter((r) => VALUE_LABELS[r.slug]);
  const open = slugs.filter((s) => VALUE_LABELS[s] && !known.some((r) => r.slug === s));
  while (chosen.length < count && open.length > 0) {
    // How unsure it is depends on which claims are rated, not on the answers, so a stand-in answer will do.
    const { covariance } = fit([...known, ...chosen.map((slug) => ({ slug, agree: 3, well: 3 }))]);
    const unsure = (slug: string) => dot(row(slug), covariance.map((r) => dot(r, row(slug))));
    open.sort((a, b) => unsure(b) - unsure(a));
    chosen.push(open.shift()!);
  }
  return chosen;
}

/** How someone uses the two questions, whatever the claims are about. */
export function ratingHabits(ratings: Rating[]) {
  const disagreed = ratings.filter((r) => r.agree < 3);
  return {
    agreed: ratings.filter((r) => r.agree > 3).length,
    between: ratings.filter((r) => r.agree === 3).length,
    disagreed: disagreed.length,
    fairToOpponents: disagreed.filter((r) => r.well > 3).length,
  };
}
