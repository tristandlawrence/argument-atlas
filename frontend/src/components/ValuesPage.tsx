"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "@/lib/authClient";
import { checkEstimate, ENOUGH, estimateValues, mostTelling, ratingHabits, type Rating, type ValueEstimate } from "@/lib/estimateValues";
import { EXAMPLE_RATINGS } from "@/lib/exampleRatings";
import { loadVotes, onVotesChange, votesFailed, votesOf } from "@/lib/myVotes";
import { IS_STATIC } from "@/lib/static";
import { VALUES, VALUE_LABELS } from "@/lib/valueLabels";
import styles from "./ValuesPage.module.css";

type ClaimRef = { id: string; slug: string; title: string };

export function ValuesPage({ claims }: { claims: ClaimRef[] }) {
  return <main className={styles.page}>{IS_STATIC ? <Example claims={claims} /> : <Live claims={claims} />}</main>;
}

function Live({ claims }: { claims: ClaimRef[] }) {
  const { data, isPending } = useSession();
  const userId = data?.user.id ?? null;
  const votes = useSyncExternalStore(
    onVotesChange,
    () => votesOf(userId),
    () => null,
  );
  const failed = useSyncExternalStore(onVotesChange, votesFailed, () => false);
  useEffect(() => {
    if (userId) loadVotes(userId);
  }, [userId]);

  if (!isPending && !userId) return <Example claims={claims} />;

  const ratings = votes && claims.flatMap(({ id, slug }) => {
    const v = votes.get(id);
    return v ? [{ slug, agree: v.agree, well: v.wellConstructed }] : [];
  });
  return (
    <>
      <h1 className={styles.heading}>Your values</h1>
      {ratings ? (
        <>
          <p className={styles.lede}>
            {ratings.length === 0
              ? "Rate some claims and this page will estimate the values behind your answers."
              : `An estimate from the ${count(ratings.length, "claim")} you’ve rated.`}{" "}
            Only you can see it. It’s worked out in your browser each time and never saved.
          </p>
          <Results ratings={ratings} claims={claims} whose="your" />
        </>
      ) : failed ? (
        <p className={styles.lede} role="alert">
          Couldn’t load your ratings. Reload the page to try again.
        </p>
      ) : (
        <p className={styles.lede}>Loading…</p>
      )}
    </>
  );
}

function Example({ claims }: { claims: ClaimRef[] }) {
  const known = new Set(claims.map((c) => c.slug));
  return (
    <>
      <h1 className={styles.heading}>What your ratings say about your values</h1>
      <p className={styles.lede}>
        Rate claims while signed in and this page estimates the values behind your answers. Only you can see it. It’s worked out in your browser each
        time and never saved.
      </p>
      <p className={styles.example}>
        <strong>This is an example.</strong> The person and their ratings are made up.{" "}
        {IS_STATIC ? "Rating is off on this read-only copy." : <Link href="/sign-in">Sign in to see your own.</Link>}
      </p>
      <Results ratings={EXAMPLE_RATINGS.filter((r) => known.has(r.slug))} claims={claims} whose="their" />
    </>
  );
}

const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? "" : "s"}`;

function Results({ ratings, claims, whose }: { ratings: Rating[]; claims: ClaimRef[]; whose: "your" | "their" }) {
  const own = whose === "your";
  const titles = new Map(claims.map((c) => [c.slug, c.title]));
  const labelled = claims.filter((c) => VALUE_LABELS[c.slug]).length;
  const habits = ratingHabits(ratings);
  const check = checkEstimate(ratings);
  const next = own ? mostTelling(ratings, claims.map((c) => c.slug)) : [];

  return (
    <>
      {ratings.length > 0 && (
        <section className={styles.section}>
          <h2>Values</h2>
          {estimateValues(ratings).map((e) => (
            <Value key={e.id} estimate={e} titles={titles} own={own} />
          ))}
        </section>
      )}

      {next.length > 0 && (
        <section className={styles.section}>
          <h2>Rate next</h2>
          <p>These would tell the estimate the most. It doesn’t say what it expects, because that could sway you.</p>
          <ClaimLinks slugs={next} titles={titles} />
        </section>
      )}

      {ratings.length > 0 && (
        <section className={styles.section}>
          <h2>How {own ? "you rate" : "they rate"}</h2>
          <p>
            {own ? "You" : "They"} agreed with {habits.agreed}, disagreed with {habits.disagreed} and landed in between on {habits.between}.
          </p>
          {habits.disagreed > 0 && (
            <p>
              Of the {count(habits.disagreed, "claim")} {own ? "you" : "they"} disagreed with, {own ? "you" : "they"} still called{" "}
              <strong>{habits.fairToOpponents} well made</strong>.
            </p>
          )}
        </section>
      )}

      {check.tested >= 5 && (
        <section className={styles.section}>
          <h2>How far to trust this</h2>
          <p>
            To test itself, the estimate hides each of {whose} ratings in turn and guesses it from the rest. It got{" "}
            <strong>
              {check.right} of {check.tested} right
            </strong>
            . Guessing {whose} most common answer every time would get {check.baseline}.
            {check.right <= check.baseline && ` So it hasn’t found much of a pattern in ${whose} ratings yet.`}
          </p>
          {check.surprises.length > 0 && (
            <>
              <p>It got {check.surprises.length === 1 ? "this one" : "these"} most wrong, so a simple label doesn’t fit here:</p>
              <ClaimLinks
                slugs={check.surprises.map((r) => r.slug)}
                titles={titles}
                note={(slug) => answer(check.surprises.find((r) => r.slug === slug)!, own)}
              />
            </>
          )}
        </section>
      )}

      <section className={styles.section}>
        <h2>How it works</h2>
        <p>
          An AI read the claims, not anyone’s ratings, and marked the {labelled} of {claims.length} where agreeing suggests a value. Facts are never
          marked. The rest is arithmetic on {own ? "your" : "one person’s"} ratings alone, with nothing from {own ? "your" : "their"} profile or from
          other people.
        </p>
        <p>It only knows the debates on this site, so read it as a prompt for thinking, not a verdict.</p>
      </section>
    </>
  );
}

const answer = (r: Rating, own: boolean) =>
  `${own ? "You" : "They"} ${["", "strongly disagreed", "disagreed", "were in between", "agreed", "strongly agreed"][r.agree]}`;

function Value({ estimate, titles, own }: { estimate: ValueEstimate; titles: Map<string, string>; own: boolean }) {
  const { low, high } = VALUES.find((v) => v.id === estimate.id)!;
  const { at, lean, reasons, debates } = estimate;
  const missing = ENOUGH - reasons.length;
  const pct = (n: number) => `${(n + 1) * 50}%`;

  return (
    <div className={styles.value}>
      <div className={styles.ends}>
        <h3>{low.name}</h3>
        <h3>{high.name}</h3>
      </div>
      <div className={styles.track} aria-hidden="true">
        <span className={styles.middle} />
        {at && (
          <>
            <span className={styles.range} style={{ left: pct(at.from), right: pct(-at.to) }} />
            <span className={styles.dot} style={{ left: pct(at.mean) }} />
          </>
        )}
      </div>
      <p>
        {at ? (
          <strong>{lean ? `Leans towards ${(lean === "low" ? low : high).phrase}` : "No clear lean either way"}</strong>
        ) : (
          `Not enough to go on. ${missing === ENOUGH ? `It needs ${count(ENOUGH, "rating")}` : `It needs ${count(missing, "more rating")}`} on this.`
        )}
        {at && debates.length === 1 && `. All of this comes from the ${debates[0]} debate, so it may be a view on that and not a wider value.`}
      </p>
      {reasons.length > 0 && (
        <details className={styles.why}>
          <summary>
            {count(reasons.length, "rating")} across {count(debates.length, "debate")}
          </summary>
          <ul>
            {reasons.map((r) => (
              <li key={r.slug}>
                <Link href={`/claim/${r.slug}`}>{titles.get(r.slug)}</Link>
                <span>
                  {answer(r, own)}
                  {r.towards && `, which points to “${(r.towards === "low" ? low : high).name}”`}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function ClaimLinks({ slugs, titles, note }: { slugs: string[]; titles: Map<string, string>; note?: (slug: string) => string }) {
  return (
    <ul className={styles.claims}>
      {slugs.map((slug) => (
        <li key={slug}>
          <Link href={`/claim/${slug}`}>{titles.get(slug)}</Link>
          {note && <span>{note(slug)}</span>}
        </li>
      ))}
    </ul>
  );
}
