import type { Metadata } from "next";
import Link from "next/link";
import { GroupName } from "@/components/GroupName";
import { STANCE_WORD } from "@/lib/copy";
import { loadClaims, loadGroups } from "@/lib/data.server";
import type { Group } from "@/lib/types";
import styles from "./groups.module.css";

export const metadata: Metadata = { title: "Where the parties stand · Argument Atlas" };

/** Every debate against every federal party, then the other groups by kind. */
export default async function GroupsPage() {
  const [groups, claims] = await Promise.all([loadGroups(), loadClaims()]);
  const parties = groups.filter((g) => g.kind === "Party" && !g.branchOf);
  const kinds = [...new Set(groups.filter((g) => g.kind !== "Party").map((g) => g.kind))].sort();

  /** In a state debate, what the party's branch there has said. */
  const positionOf = (party: Group, slug: string) =>
    [party, ...groups.filter((g) => g.branchOf?.slug === party.slug)].flatMap((g) => g.positions).find((p) => p.claim.slug === slug);
  const debates = claims.filter((c) => c.isRoot && parties.some((g) => positionOf(g, c.slug))).sort((a, b) => a.title.localeCompare(b.title));

  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>Where the parties stand</h1>
      <p className={styles.lede}>
        What each party has said about the debates here. Choose an answer to see their words, the date and the source. Parties are in alphabetical order.
      </p>

      {/* The roles are written out because the phone layout would otherwise lose them. */}
      <table className={styles.table} role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col" className={styles.corner}>
              Debate
            </th>
            {parties.map((g) => (
              <th key={g.slug} role="columnheader" scope="col">
                <GroupName group={g} link />
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {debates.map((d) => (
            <tr key={d.slug} role="row">
              <th role="rowheader" scope="row">
                <Link href={`/claim/${d.slug}`}>{d.title}</Link>
              </th>
              {parties.map((g) => {
                const p = positionOf(g, d.slug);
                return (
                  <td key={g.slug} role="cell">
                    {p ? (
                      <Link href={`/claim/${d.slug}#positions`} data-stance={p.stance} title={p.summary}>
                        {STANCE_WORD[p.stance]}
                      </Link>
                    ) : (
                      <span className={styles.none}>
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">Nothing recorded</span>
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>
        “For” means for the claim in the first column, and not for a law or a party. A dash means we have not recorded a position, which does not mean the party has
        none. In Victorian debates the answer is the party’s Victorian branch.
      </p>

      <h2 className={styles.subheading}>Other groups</h2>
      <div className={styles.kinds}>
        {["State parties", ...kinds].map((kind) => (
          <section key={kind}>
            <h3>{kind === "State parties" ? kind : `${kind}s`}</h3>
            <ul>
              {groups
                .filter((g) => (kind === "State parties" ? g.branchOf : g.kind === kind))
                .map((g) => (
                  <li key={g.slug}>
                    <GroupName group={g} link />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
