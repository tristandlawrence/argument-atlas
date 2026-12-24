import Link from "next/link";
import type { GroupRef } from "@/lib/types";
import styles from "./GroupName.module.css";

/**
 * A party or group by name. A party has its own colour as a small flag beside the name and nowhere else, because red and
 * green already mean against and for here, and they are also two parties' colours.
 */
export function GroupName({ group, link = false }: { group: GroupRef; link?: boolean }) {
  const name = (
    <>
      {group.color && <span className={styles.flag} style={{ background: group.color }} aria-hidden="true" />}
      {group.name}
    </>
  );
  return link ? (
    <Link href={`/group/${group.slug}`} className={styles.name}>
      {name}
    </Link>
  ) : (
    <span className={styles.name}>{name}</span>
  );
}
