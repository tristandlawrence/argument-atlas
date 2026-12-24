const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

// One list for the whole page, fetched the first time a card asks for it.
let owner: string | null = null;
let rated: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();

function publish(next: ReadonlySet<string>) {
  rated = next;
  listeners.forEach((fn) => fn());
}

export function noteVote(claimId: string) {
  if (rated) publish(new Set([...rated, claimId]));
}

/** Asks for this person's list, unless it has already been asked for. */
export function loadVotes(userId: string) {
  if (owner === userId) return;
  owner = userId;
  rated = null;
  fetch(`${API_URL}/my-votes`, { credentials: "include", cache: "no-store" })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((ids: string[]) => owner === userId && publish(new Set(ids)))
    .catch(() => {
      // Results stay hidden, and the next page asks again.
      owner = null;
    });
}

export function onVotesChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** What this person has rated, or null while that isn't known. */
export const votesOf = (userId: string | null) => (owner === userId ? rated : null);
