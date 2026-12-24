import type { Score } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

// One list for the whole page, fetched the first time a card asks for it.
export type MyVote = { agree: Score; wellConstructed: Score };
type MyVotes = ReadonlyMap<string, MyVote>;

let owner: string | null = null;
let rated: MyVotes | null = null;
let failed = false;
const listeners = new Set<() => void>();

function publish(next: MyVotes | null) {
  rated = next;
  listeners.forEach((fn) => fn());
}

export function noteVote(claimId: string, vote: MyVote) {
  if (rated) publish(new Map([...rated, [claimId, vote]]));
}

/** Asks for this person's list, unless it has already been asked for. */
export function loadVotes(userId: string) {
  if (owner === userId) return;
  owner = userId;
  rated = null;
  failed = false;
  fetch(`${API_URL}/my-votes`, { credentials: "include", cache: "no-store" })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((votes: (MyVote & { claimId: string })[]) => owner === userId && publish(new Map(votes.map((v) => [v.claimId, v]))))
    .catch(() => {
      // Results stay hidden, and the next page asks again.
      if (owner !== userId) return;
      owner = null;
      failed = true;
      publish(null);
    });
}

export function onVotesChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Whether the last attempt to fetch the list failed. */
export const votesFailed = () => failed;

/** How this person rated each claim they have rated, or null while that isn't known. */
export const votesOf = (userId: string | null) => (owner === userId ? rated : null);
