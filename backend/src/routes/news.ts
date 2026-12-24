import { Router } from "express";
import { prisma } from "../lib/prisma.ts";
import { articleStats } from "../lib/serialize.ts";
import { GROUP_REF } from "./claims.ts";

export const newsRouter = Router();

/**
 * Every public piece in the atlas, once each, with the claims it argues about. The order and content are the same for
 * everyone. Anything chosen from a reader's own ratings happens on their device, and only if they turn it on.
 */
newsRouter.get("/news", async (_req, res) => {
  const [voices, connections] = await Promise.all([
    prisma.voice.findMany({
      include: {
        votes: { select: { voterId: true, agree: true, wellConstructed: true, newArgument: true } },
        group: { select: GROUP_REF },
        claim: { select: { id: true, slug: true, title: true, tags: true, place: true, wayOfId: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.connection.findMany({ select: { fromClaimId: true, toClaimId: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const parent = new Map<string, string>();
  for (const c of connections) if (!parent.has(c.fromClaimId)) parent.set(c.fromClaimId, c.toClaimId);
  const claims = new Map((await prisma.claim.findMany({ select: { id: true, slug: true, title: true, wayOfId: true, stage: true } })).map((c) => [c.id, c]));

  /** The debate a claim belongs to: itself if it is one, or the first one found on the way up. */
  function debateOf(id: string) {
    const seen = new Set<string>();
    let at = claims.get(id)!;
    while (!at.stage && !seen.has(at.id)) {
      seen.add(at.id);
      const next = claims.get(at.wayOfId ?? parent.get(at.id) ?? "");
      if (!next) break;
      at = next;
    }
    return { slug: at.slug, title: at.title };
  }

  const byUrl = new Map<string, typeof voices>();
  for (const v of voices) byUrl.set(v.url, [...(byUrl.get(v.url) ?? []), v]);
  const items = [...byUrl.values()].map((same) => {
    const [first] = same;
    // A rating is stored on each claim the article is attached to, so count each person once.
    const votes = [...new Map(same.flatMap((v) => v.votes).map((v) => [v.voterId, v])).values()];
    return {
      voiceId: first.id,
      url: first.url,
      title: first.title,
      outlet: first.outlet,
      author: first.author,
      kind: first.kind,
      publishedOn: same.find((v) => v.publishedOn)?.publishedOn ?? null,
      // One article can be on several claims, and only one of them may have the line.
      adds: same.find((v) => v.adds)?.adds ?? null,
      isNew: same.some((v) => v.isNew),
      group: first.group,
      ...articleStats(votes),
      claims: same.map((v) => ({
        id: v.claim.id,
        slug: v.claim.slug,
        title: v.claim.title,
        tags: v.claim.tags,
        place: v.claim.place,
        stance: v.stance,
        debate: debateOf(v.claimId),
      })),
    };
  });
  // Newest first. A piece with no date goes last, because we can't say it is recent.
  items.sort((a, b) => (b.publishedOn?.getTime() ?? 0) - (a.publishedOn?.getTime() ?? 0) || a.title.localeCompare(b.title));
  res.json(items);
});
