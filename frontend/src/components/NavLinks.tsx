"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./SiteHeader.module.css";

const ITEMS: { href: string; label: string; /** For the phone bar, where five have to fit. */ short?: string; icon: string; match: (path: string) => boolean }[] = [
  { href: "/claims", label: "All claims", short: "Claims", icon: "M3 3h14v5H3zM3 12h14v5H3z", match: (p: string) => /^\/(claims?|type|tag)(\/|$)/.test(p) },
  { href: "/groups", label: "Groups and parties", short: "Groups", icon: "M5 17.5V3M5 3.5h11l-2.5 3.75L16 11H5", match: (p: string) => /^\/groups?(\/|$)/.test(p) },
  { href: "/news", label: "News", icon: "M3 4h14v12H3zM6 7.5h8M6 10h3.5v3H6zM12 10h2M12 13h2", match: (p: string) => p.startsWith("/news") },
  {
    href: "/graph",
    label: "Graph",
    icon: "M2.5 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13.5 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 4.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5.5 13 9 6.5M14.5 13 11 6.5",
    match: (p: string) => p.startsWith("/graph"),
  },
  { href: "/about", label: "About", icon: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 9v5M10 6v.6", match: (p: string) => p.startsWith("/about") },
];

/** The same links twice: a row in the header on wide screens, a bar fixed to the bottom on phones. The site name in the header is the way home. */
export function NavLinks({ variant }: { variant: "header" | "tabs" }) {
  const pathname = usePathname();
  return (
    <nav className={variant === "header" ? styles.nav : styles.tabBar} aria-label="Main">
      {ITEMS.map((item) => {
        const on = item.match(pathname);
        return (
          <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined} className={variant === "header" ? styles.navLink : styles.tab}>
            {variant === "tabs" && (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d={item.icon} />
              </svg>
            )}
            {variant === "tabs" ? (item.short ?? item.label) : item.label}
          </Link>
        );
      })}
    </nav>
  );
}
