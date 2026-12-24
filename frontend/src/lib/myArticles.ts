import { useSyncExternalStore } from "react";

/**
 * Which articles this person has opened and how they rated them, kept on this device. Rating unlocks once an article
 * has been opened. That is a nudge to read first and not proof that anyone did: we can't see what happens on a
 * publisher's page.
 */
export type ArticleAnswers = { agree: boolean | null; well: boolean | null; fresh: boolean | null };
type Mine = Readonly<Record<string, ArticleAnswers>>;

const KEY = "articles";
const NONE: Mine = {};
let mine: Mine | null = null;
const listeners = new Set<() => void>();

function read(): Mine {
  if (mine) return mine;
  try {
    mine = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Mine;
  } catch {
    mine = NONE;
  }
  return mine;
}

function save(url: string, answers: ArticleAnswers) {
  mine = { ...read(), [url]: answers };
  try {
    localStorage.setItem(KEY, JSON.stringify(mine));
  } catch {
    // Storage can be full or blocked. The page still works until it is closed.
  }
  listeners.forEach((fn) => fn());
}

export const UNANSWERED: ArticleAnswers = { agree: null, well: null, fresh: null };

export function noteOpened(url: string) {
  if (!read()[url]) save(url, UNANSWERED);
}

export const noteAnswers = save;

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** This person's answers about every article they have opened, by address. */
export const useMyArticles = () => useSyncExternalStore(subscribe, read, () => NONE);
