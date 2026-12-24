import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupName } from "@/components/GroupName";
import { day, STANCE_WORD, STATUS_LABEL } from "@/lib/copy";
import { loadClaims, loadGroups } from "@/lib/data.server";
import { IS_STATIC } from "@/lib/static";
import styles from "../../groups/groups.module.css";

// Snapshot build only, for the reason given in claim/[id]/page.tsx.
export const generateStaticParams = IS_STATIC ? async () => (await loadGroups()).map((g) => ({ slug: g.slug })) : undefined;

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return (await loadGroups()).find((g) => g.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const group = await find(params);
  return { title: `${group?.name ?? "Not found"} · Argument Atlas` };
}

/** One party or group: what it has said about each debate, with the date and source. The same layout for every group. */
export default async function GroupPage({ params }: Props) {
  const [group, groups, claims] = await Promise.all([find(params), loadGroups(), loadClaims()]);
  if (!group) notFound();

  const said = new Set(group.positions.map((p) => p.claim.slug));
  // The same debates as the table of parties, plus any other national one. A branch there answers for its party.
  const parties = groups.filter((g) => g.kind === "Party");
  const answered = new Set(parties.filter((g) => g.slug === group.slug || g.branchOf?.slug === group.slug).flatMap((g) => g.positions.map((p) => p.claim.slug)));
  const compared = new Set(parties.flatMap((g) => g.positions.map((p) => p.claim.slug)));
  // Only parties, because nobody expects a council or an industry group to have a view on everything.
  const silent =
    group.kind === "Party"
      ? claims.filter((c) => c.isRoot && !answered.has(c.slug) && (group.branchOf ? c.place === group.place : c.place === "AUSTRALIA" || compared.has(c.slug)))
      : [];
  const alone = group.proposals.filter((p) => !p.wayOf || !said.has(p.wayOf.slug));

  return (
    <main className={styles.main}>
      <p className={styles.source}>
        <Link href="/groups">Where the parties stand</Link> · {group.kind}
      </p>
      <h1 className={styles.heading}>
        <GroupName group={group} />
      </h1>
      <p className={styles.lede}>
        {group.about}
        {group.branchOf && (
          <>
            {" "}
            See also the federal <GroupName group={group.branchOf} link />.
          </>
        )}
        {group.branches.map((b) => (
          <span key={b.slug}>
            {" "}
            See also <GroupName group={b} link />.
          </span>
        ))}
        {group.url && (
          <>
            {" "}
            <a href={group.url} target="_blank" rel="noopener noreferrer">
              Their website
            </a>
          </>
        )}
      </p>

      <h2 className={styles.subheading}>What it has said</h2>
      <p className={styles.source}>In our words, with the source. “For” means for the claim as it is written here.</p>
      <ul className={styles.positions}>
        {group.positions.map((p) => {
          const plan = group.proposals.find((w) => w.wayOf?.slug === p.claim.slug);
          return (
            <li key={p.claim.slug}>
              <span className={styles.side} data-stance={p.stance}>
                {STANCE_WORD[p.stance]}
              </span>
              <div>
                <h3 className={styles.claim}>
                  <Link href={`/claim/${p.claim.slug}`}>{p.claim.title}</Link>
                </h3>
                <p className={styles.summary}>{p.summary}</p>
                {plan && (
                  <p className={styles.summary}>
                    <strong>Its own version{plan.status && `, ${STATUS_LABEL[plan.status].toLowerCase()}`}:</strong> <Link href={`/claim/${plan.slug}`}>{plan.title}</Link>
                  </p>
                )}
                <p className={styles.source}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer">
                    {p.sourceTitle}
                  </a>
                  {p.asOf ? `, ${day(p.asOf)}` : ", no exact date given"}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      {alone.length > 0 && (
        <>
          <h2 className={styles.subheading}>What it has proposed</h2>
          <ul className={styles.plain}>
            {alone.map((p) => (
              <li key={p.slug}>
                <Link href={`/claim/${p.slug}`}>{p.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {group.voices.length > 0 && (
        <>
          <h2 className={styles.subheading}>In its own words</h2>
          <ul className={styles.plain}>
            {group.voices.map((v) => (
              <li key={v.url}>
                <a href={v.url} target="_blank" rel="noopener noreferrer">
                  {v.title}
                </a>
                <span className={styles.source}>{[v.author, v.publishedOn && day(v.publishedOn)].filter(Boolean).map((x) => `, ${x}`)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {silent.length > 0 && (
        <>
          <h2 className={styles.subheading}>Nothing recorded yet</h2>
          <p className={styles.source}>We have not recorded a position from {group.name} on these. That does not mean it has none.</p>
          <ul className={styles.plain}>
            {silent.map((c) => (
              <li key={c.slug}>
                <Link href={`/claim/${c.slug}`}>{c.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
