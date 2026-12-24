"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useSession } from "@/lib/authClient";
import { ratedBy } from "@/lib/copy";
import { loadVotes, onVotesChange, votesOf } from "@/lib/myVotes";
import { IS_STATIC } from "@/lib/static";
import { MIN_RATERS } from "@/lib/types";

/**
 * Shows a claim's results, or `instead` to someone who is signed in and hasn't rated it. Seeing how others rated a
 * claim sways the rating, so signed-in people see results only once they have given theirs. While it isn't known
 * who is reading, results stay hidden. Given `raters`, it also shows `instead` until there are enough of them.
 */
export function ResultsGate({
  claimId,
  raters = MIN_RATERS,
  instead,
  children,
}: {
  claimId: string;
  raters?: number;
  instead: ReactNode;
  children: ReactNode;
}) {
  const { data, isPending } = useSession();
  const userId = data?.user.id ?? null;
  const mine = useSyncExternalStore(
    onVotesChange,
    () => votesOf(userId),
    () => null,
  );
  useEffect(() => {
    if (userId) loadVotes(userId);
  }, [userId]);

  // The session can arrive before React has caught up with the server's page, which always has it pending.
  const caughtUp = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (raters < MIN_RATERS) return instead;
  if (IS_STATIC) return children;
  return !caughtUp || isPending || (userId && !mine?.has(claimId)) ? instead : children;
}

/** What stands in for a claim's results until they can be shown: how many people have rated it, and what it takes. */
export function ResultsNote({ raters, className }: { raters: number; className?: string }) {
  if (raters === 0) return <p className={className}>Nobody has rated this yet.</p>;
  return (
    <p className={className}>
      {ratedBy(raters)}. {raters < MIN_RATERS ? `Results show once ${MIN_RATERS} have.` : "Rate it to see what they think."}
    </p>
  );
}
