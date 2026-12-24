"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useSession } from "@/lib/authClient";
import { loadVotes, onVotesChange, votesOf } from "@/lib/myVotes";
import { IS_STATIC } from "@/lib/static";

/**
 * Shows a claim's results, or `instead` to someone who is signed in and hasn't rated it. Seeing how others rated a
 * claim sways the rating, so signed-in people see results only once they have given theirs. While it isn't known
 * who is reading, results stay hidden.
 */
export function ResultsGate({ claimId, instead, children }: { claimId: string; instead: ReactNode; children: ReactNode }) {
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

  if (IS_STATIC) return children;
  return !caughtUp || isPending || (userId && !mine?.has(claimId)) ? instead : children;
}

/** What stands in for a claim's results until the reader has rated it: how many have, and what they show. */
export function ResultsNote({ raters, className }: { raters: number; className?: string }) {
  if (raters === 0) return <p className={className}>Nobody has rated this yet.</p>;
  return (
    <p className={className}>
      {raters} {raters === 1 ? "person has" : "people have"} rated this. Rate it to see what they think.
    </p>
  );
}
