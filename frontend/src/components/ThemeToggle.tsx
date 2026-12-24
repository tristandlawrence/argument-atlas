"use client";

import styles from "./ThemeToggle.module.css";

/** Flips the theme set on <html> before first paint (see layout.tsx). The attribute is the state, so nothing here can disagree with it. */
export function ThemeToggle() {
  function flip() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage can be blocked; the theme still changes for this page.
    }
  }

  return (
    <button type="button" className={styles.toggle} onClick={flip} aria-label="Switch between light and dark theme" title="Light or dark theme">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M10 3a7 7 0 0 1 0 14z" fill="currentColor" />
      </svg>
    </button>
  );
}
