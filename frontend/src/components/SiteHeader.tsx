import Link from "next/link";
import styles from "./SiteHeader.module.css";
import { ThemeToggle } from "./ThemeToggle";
import { AuthNavItem } from "./AuthNavItem";
import { NavLinks } from "./NavLinks";
import { BASE_PATH, IS_STATIC } from "@/lib/static";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} title="Home">
        <svg width="24" height="24" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <ellipse cx="18" cy="18" rx="15" ry="6" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="18" y1="3" x2="18" y2="33" stroke="currentColor" strokeWidth="2" />
        </svg>
        <span className={styles.wordmark}>Argument Atlas</span>
      </Link>
      <NavLinks variant="header" />
      <div className={styles.tools}>
        {/* A plain GET form: works before hydration and lands on a linkable view. */}
        <form action={`${BASE_PATH}/claims${IS_STATIC ? "/" : ""}`} role="search" className={styles.search}>
          <input type="search" name="q" placeholder="Search claims" aria-label="Search claims" className={styles.searchInput} />
        </form>
        <ThemeToggle />
        <AuthNavItem />
      </div>
    </header>
  );
}
