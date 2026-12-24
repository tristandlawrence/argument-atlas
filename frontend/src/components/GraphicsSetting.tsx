"use client";

import { useSyncExternalStore } from "react";
import styles from "./GraphicsSetting.module.css";

const CHOICES = [
  ["interesting", "When interesting"],
  ["always", "Always"],
  ["never", "Never"],
] as const;

// The attribute on <html> is the state, as with the theme: set before first paint in layout.tsx, read by the cards' CSS.
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function GraphicsSetting() {
  const value = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.graphics ?? "interesting",
    () => "interesting",
  );

  function choose(next: string) {
    document.documentElement.dataset.graphics = next;
    try {
      localStorage.setItem("graphics", next);
    } catch {
      // Storage can be blocked; the choice still holds for this page.
    }
    listeners.forEach((fn) => fn());
  }

  return (
    <label className={styles.setting}>
      Show graphics
      <select value={value} onChange={(e) => choose(e.target.value)}>
        {CHOICES.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
