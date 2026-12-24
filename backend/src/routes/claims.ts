import { Router } from "express";
import { prisma } from "../lib/prisma.ts";
import { uniqueSlug } from "../lib/slug.ts";
import { requireVoterId } from "../lib/voter.ts";
import { expireIfStale, checkAutoContest, enterContested } from "../lib/contested.ts";
import { claimVoteDemographicBreakdown, isDemographicDimension } from "../lib/demographics.ts";
import {
  ageLabel,
  challengeCounts,
  claimSummary,
  contentiousStatus,
  stageStatus,
  voiceSummary,
  strengthDefinition,
  strengthDistribution,
  strengthMark,
  isScore,
  SCALE,
  voteStats,
} from "../lib/serialize.ts";

export const claimsRouter = Router();

/** Enough of a group to name it and link to its page. */
export const GROUP_REF = { slug: true, name: true, kind: true, color: true };

const DETAIL_INCLUDE = {
  timeline: { orderBy: { sortOrder: "asc" as const } },
  evidenceItems: { orderBy: { createdAt: "asc" as const } },
  votes: true,
  revisions: { orderBy: { createdAt: "desc" as const } },
  // Newest first, and pieces with no date last.
  voices: { include: { votes: true, group: { select: GROUP_REF } }, orderBy: [{ publishedOn: { sort: "desc" as const, nulls: "last" as const } }, { createdAt: "asc" as const }] },
  positions: { include: { group: { select: GROUP_REF } }, orderBy: { sortOrder: "asc" as const } },
  proposedBy: { select: GROUP_REF },
  wayOf: { select: { slug: true, title: true } },
  ways: { include: { proposedBy: { select: GROUP_REF }, _count: { select: { votes: true } }, arguedBy: { select: { relation: true } } }, orderBy: { proposedBy: { name: "asc" as const } } },
  usedIn: {
    include: {
      toClaim: { include: { votes: true, arguedBy: { include: { fromClaim: true } } } },
      strengthVotes: true,
      challenges: true,
    },
  },
  arguedBy: {
    include: {
      fromClaim: { include: { votes: true, arguedBy: { include: { fromClaim: true } } } },
      strengthVotes: true,
      challenges: true,
    },
  },
};

function strengthDefinitions(relation: string) {
  return {
    decisive: strengthDefinition("DECISIVE", relation),
    relevant: strengthDefinition("RELEVANT", relation),
    tangential: strengthDefinition("TANGENTIAL", relation),
  };
}

function buildUpwardRow(
  conn: {
    id: string;
    relation: string;
    statedStrength: string;
    contentiousAsOf: Date | null;
    strengthVotes: { value: string }[];
    challenges: { kind: string }[];
    toClaim: Parameters<typeof claimSummary>[0] & { tags: string[]; votes: { id: string; agree: number; wellConstructed: number }[] };
  },
  thisClaim: { tags: string[] }
) {
  const parent = conn.toClaim;
  const crossDebate = (parent.tags[0] ?? null) !== (thisClaim.tags[0] ?? null);
  const relWord = conn.relation === "SUPPORTS" ? "supports" : "contradicts";
  return {
    connectionId: conn.id,
    relation: conn.relation,
    statedStrength: conn.statedStrength,
    contentious: contentiousStatus(conn.contentiousAsOf),
    challenges: challengeCounts(conn.challenges),
    ...strengthMark(conn.statedStrength),
    otherClaim: { id: parent.id, slug: parent.slug, title: parent.title },
    crossDebate,
    contextLabel: crossDebate ? `ANOTHER DEBATE · ${parent.tags[0] ?? ""}` : parent.tags.join(" · "),
    raterCount: parent.votes.length,
    claimItself: claimSummary(parent),
    relationSentence: `This claim ${relWord} “${parent.title}”`,
    strengthRaterCount: conn.strengthVotes.length,
    strengthDistribution: strengthDistribution(conn.strengthVotes),
    strengthDefinitions: strengthDefinitions(conn.relation),
  };
}

function buildDownwardRow(conn: {
  id: string;
  relation: string;
  statedStrength: string;
  contentiousAsOf: Date | null;
  strengthVotes: { value: string }[];
  challenges: { kind: string }[];
  fromClaim: Parameters<typeof claimSummary>[0];
}, thisClaim: { title: string }) {
  const child = conn.fromClaim;
  const relWord = conn.relation === "SUPPORTS" ? "Supports" : "Contradicts";
  return {
    connectionId: conn.id,
    relation: conn.relation,
    statedStrength: conn.statedStrength,
    contentious: contentiousStatus(conn.contentiousAsOf),
    challenges: challengeCounts(conn.challenges),
    ...strengthMark(conn.statedStrength),
    otherClaim: { id: child.id, slug: child.slug, title: child.title },
    claimItself: claimSummary(child),
    relationSentence: `${relWord} “${thisClaim.title}”`,
    strengthRaterCount: conn.strengthVotes.length,
    strengthDistribution: strengthDistribution(conn.strengthVotes),
    strengthDefinitions: strengthDefinitions(conn.relation),
  };
}

/**
 * A debate is a claim with arguments beneath it that is not one party's version of another claim, and that either
 * argues in nothing else or has been given a stage by the editors. The stage lets a debate also be an argument in a
 * larger one, as parking rules are in the debate about activity centres.
 */
function isDebate(c: { stage: string | null; wayOfId: string | null }, usedInCount: number, arguedByCount: number) {
  return arguedByCount > 0 && !c.wayOfId && (usedInCount === 0 || c.stage !== null);
}

const CLAIM_TYPES = ["FACT", "OPINION", "VALUE", "PROPOSAL"];

claimsRouter.get("/claims", async (req, res) => {
  const type = typeof req.query.type === "string" ? req.query.type.toUpperCase() : undefined;
  const tag = typeof req.query.tag === "string" ? req.query.tag.toUpperCase() : undefined;
  if (type && !CLAIM_TYPES.includes(type)) return res.status(400).json({ error: "Unknown claim type" });
  const claims = await prisma.claim.findMany({
    where: {
      ...(type ? { type: type as "FACT" | "OPINION" | "VALUE" | "PROPOSAL" } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      oneLiner: true,
      type: true,
      tags: true,
      evidenceStrength: true,
      contestedAt: true,
      createdAt: true,
      place: true,
      stage: true,
      reviewOn: true,
      wayOfId: true,
      proposedBy: { select: GROUP_REF },
      votes: { select: { agree: true, wellConstructed: true } },
      arguedBy: {
        select: {
          relation: true,
          contentiousAsOf: true,
          fromClaim: { select: { slug: true, title: true, _count: { select: { votes: true } } } },
        },
      },
      usedIn: { select: { contentiousAsOf: true } },
      _count: { select: { usedIn: true, voices: true } },
    },
  });
  // The browse list carries enough to filter by every classification the
  // product uses, without a second request per claim.
  res.json(
    claims.map((c) => {
      const contentious = c.arguedBy.find((a) => a.contentiousAsOf);
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        oneLiner: c.oneLiner,
        type: c.type,
        tags: c.tags,
        evidenceStrength: c.evidenceStrength,
        contestedAt: c.contestedAt,
        createdAt: c.createdAt,
        place: c.place,
        stage: stageStatus(c),
        proposedBy: c.proposedBy,
        ...voteStats(c.votes),
        supportsCount: c.arguedBy.filter((a) => a.relation === "SUPPORTS").length,
        contradictsCount: c.arguedBy.filter((a) => a.relation === "CONTRADICTS").length,
        usedInCount: c._count.usedIn,
        voiceCount: c._count.voices,
        isRoot: isDebate(c, c._count.usedIn, c.arguedBy.length),
        isTurningPoint: c.usedIn.some((u) => u.contentiousAsOf),
        turnsOn: contentious
          ? {
              slug: contentious.fromClaim.slug,
              title: contentious.fromClaim.title,
              raterCount: contentious.fromClaim._count.votes,
              reviewDue: !!contentiousStatus(contentious.contentiousAsOf)?.reviewDue,
            }
          : null,
      };
    })
  );
});

// Counts per type and per tag, for the classification pages and tooltips.
claimsRouter.get("/claims/facets", async (_req, res) => {
  const claims = await prisma.claim.findMany({ select: { type: true, tags: true } });
  const byType: Record<string, number> = {};
  const byTag: Record<string, number> = {};
  for (const c of claims) {
    byType[c.type] = (byType[c.type] ?? 0) + 1;
    for (const t of c.tags) byTag[t] = (byTag[t] ?? 0) + 1;
  }
  res.json({ byType, byTag });
});

// The whole atlas as nodes and edges, for the graph view. Light on purpose:
// titles, types, tags, counts and the connection relation/strength only.
claimsRouter.get("/graph", async (_req, res) => {
  const [claims, connections] = await Promise.all([
    prisma.claim.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        type: true,
        tags: true,
        stage: true,
        wayOfId: true,
        _count: { select: { votes: true, usedIn: true, arguedBy: true } },
      },
    }),
    prisma.connection.findMany({
      select: { id: true, fromClaimId: true, toClaimId: true, relation: true, statedStrength: true, contentiousAsOf: true },
    }),
  ]);
  res.json({
    nodes: claims.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      type: c.type,
      tags: c.tags,
      raterCount: c._count.votes,
      arguedByCount: c._count.arguedBy,
      usedInCount: c._count.usedIn,
      isRoot: isDebate(c, c._count.usedIn, c._count.arguedBy),
    })),
    edges: [
      ...connections.map((e) => ({
        id: e.id,
        from: e.fromClaimId,
        to: e.toClaimId,
        relation: e.relation as string,
        strength: e.statedStrength as string,
        contentious: !!e.contentiousAsOf,
      })),
      // Neither for nor against, so it has a relation of its own.
      ...claims.flatMap((c) =>
        c.wayOfId ? [{ id: `way-${c.id}`, from: c.id, to: c.wayOfId, relation: "WAY_OF", strength: "RELEVANT", contentious: false }] : [],
      ),
    ],
  });
});

claimsRouter.get("/claims/:idOrSlug", async (req, res) => {
  const claim = await prisma.claim.findFirst({
    where: { OR: [{ id: req.params.idOrSlug }, { slug: req.params.idOrSlug }] },
    include: DETAIL_INCLUDE,
  });
  if (!claim) return res.status(404).json({ error: "Claim not found" });

  await expireIfStale(claim);
  const fresh = claim.contestedAt && claim.contestedUntil && claim.contestedUntil.getTime() < Date.now()
    ? await prisma.claim.findUniqueOrThrow({ where: { id: claim.id }, include: DETAIL_INCLUDE })
    : claim;

  const stats = voteStats(fresh.votes);
  const revisionAuthorCount = new Set(fresh.revisions.map((r) => r.authorId)).size;
  const usedIn = fresh.usedIn.map((c) => buildUpwardRow(c, fresh));
  const supports = fresh.arguedBy.filter((c) => c.relation === "SUPPORTS").map((c) => buildDownwardRow(c, fresh));
  const contradicts = fresh.arguedBy.filter((c) => c.relation === "CONTRADICTS").map((c) => buildDownwardRow(c, fresh));

  res.json({
    id: fresh.id,
    slug: fresh.slug,
    title: fresh.title,
    oneLiner: fresh.oneLiner,
    body: fresh.body,
    type: fresh.type,
    evidenceStrength: fresh.evidenceStrength,
    tags: fresh.tags,
    contextBackground: fresh.contextBackground,
    contextDisagreement: fresh.contextDisagreement,
    contested: fresh.contestedAt
      ? { reason: fresh.contestedReason, since: fresh.contestedAt, until: fresh.contestedUntil }
      : null,
    ageLabel: ageLabel(fresh.createdAt),
    place: fresh.place,
    stage: stageStatus(fresh),
    wayOf: fresh.wayOf
      ? { ...fresh.wayOf, proposedBy: fresh.proposedBy, proposedOn: fresh.proposedOn, target: fresh.target, status: fresh.proposalStatus }
      : null,
    ways: fresh.ways.map((w) => ({
      slug: w.slug,
      title: w.title,
      proposedBy: w.proposedBy,
      proposedOn: w.proposedOn,
      target: w.target,
      status: w.proposalStatus,
      raterCount: w._count.votes,
      supportsCount: w.arguedBy.filter((a) => a.relation === "SUPPORTS").length,
      contradictsCount: w.arguedBy.filter((a) => a.relation === "CONTRADICTS").length,
    })),
    positions: fresh.positions.map(({ id, group, stance, summary, asOf, sourceTitle, url }) => ({
      id,
      group,
      stance,
      summary,
      asOf,
      sourceTitle,
      url,
    })),
    timeline: fresh.timeline.map((t) => ({ label: t.label, text: t.text })),
    evidenceItems: fresh.evidenceItems,
    stats: {
      revisionCount: fresh.revisions.length,
      revisionAuthorCount,
      connectionCount: usedIn.length + supports.length + contradicts.length,
      evidenceCount: fresh.evidenceItems.length,
      crossDebateUsedInCount: usedIn.filter((r) => r.crossDebate).length,
    },
    votes: stats,
    voices: fresh.voices.map(voiceSummary),
    usedIn,
    supports,
    contradicts,
    revisions: fresh.revisions.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      summary: r.summary,
      pending: r.pending,
      createdAt: r.createdAt,
      snapshot: r.snapshot,
    })),
  });
});

claimsRouter.get("/claims/:id/demographics/:dimension", async (req, res) => {
  if (!isDemographicDimension(req.params.dimension)) {
    return res.status(400).json({ error: "Unknown demographic dimension" });
  }
  const breakdown = await claimVoteDemographicBreakdown(req.params.id, req.params.dimension);
  res.json({ dimension: req.params.dimension, minGroupSize: 20, groups: breakdown });
});

claimsRouter.post("/claims", async (req, res) => {
  const { title, oneLiner, body, type, evidenceStrength, tags, contextBackground, contextDisagreement, authorName, summary, connection } = req.body;
  if (!title || !authorName || !summary) {
    return res.status(400).json({ error: "title, authorName and summary are required" });
  }
  const slug = await uniqueSlug(title);
  const claim = await prisma.claim.create({
    data: {
      slug,
      title,
      oneLiner: oneLiner ?? "",
      body: body ?? "",
      type: type ?? "OPINION",
      evidenceStrength: evidenceStrength ?? "NONE",
      tags: tags ?? [],
      contextBackground: contextBackground ?? "",
      contextDisagreement: contextDisagreement ?? "",
      revisions: {
        create: { authorId: authorName, authorName, summary, snapshot: {}, pending: false },
      },
      ...(connection
        ? {
            usedIn: {
              create: {
                toClaimId: connection.toClaimId,
                relation: connection.relation,
                statedStrength: connection.statedStrength ?? "RELEVANT",
                statedReason: connection.statedReason ?? summary,
              },
            },
          }
        : {}),
    },
  });
  res.status(201).json({ id: claim.id, slug: claim.slug });
});

claimsRouter.patch("/claims/:id", async (req, res) => {
  const { authorName, summary, ...fields } = req.body;
  if (!authorName || !summary) return res.status(400).json({ error: "authorName and summary are required" });

  const claim = await prisma.claim.findUnique({ where: { id: req.params.id } });
  if (!claim) return res.status(404).json({ error: "Claim not found" });
  await expireIfStale(claim);
  const current = await prisma.claim.findUniqueOrThrow({ where: { id: claim.id } });

  const snapshot: Record<string, unknown> = {};
  for (const key of Object.keys(fields)) {
    snapshot[key] = (current as Record<string, unknown>)[key];
  }

  if (current.contestedAt) {
    await prisma.claimRevision.create({
      data: { claimId: claim.id, authorId: authorName, authorName, summary, snapshot: fields, pending: true },
    });
    return res.json({ pending: true });
  }

  await prisma.$transaction([
    prisma.claim.update({ where: { id: claim.id }, data: fields }),
    prisma.claimRevision.create({
      data: { claimId: claim.id, authorId: authorName, authorName, summary, snapshot, pending: false },
    }),
  ]);
  res.json({ pending: false });
});

claimsRouter.post("/claims/:id/vote", async (req, res) => {
  const voterId = requireVoterId(req);
  const { agree, wellConstructed } = req.body;
  if (!isScore(agree) || !isScore(wellConstructed)) {
    return res.status(400).json({ error: `agree and wellConstructed must be whole numbers from 1 to ${SCALE}` });
  }
  const vote = await prisma.claimVote.upsert({
    where: { claimId_voterId: { claimId: req.params.id, voterId } },
    create: { claimId: req.params.id, voterId, agree, wellConstructed },
    update: { agree, wellConstructed },
  });
  res.json(vote);
});

claimsRouter.post("/claims/:id/revisions/:revisionId/revert", async (req, res) => {
  const voterId = requireVoterId(req);
  const { authorName } = req.body;
  const revision = await prisma.claimRevision.findUnique({ where: { id: req.params.revisionId } });
  if (!revision || revision.claimId !== req.params.id) return res.status(404).json({ error: "Revision not found" });

  const snapshot = revision.snapshot as Record<string, unknown>;
  await prisma.$transaction([
    prisma.claim.update({ where: { id: req.params.id }, data: snapshot }),
    prisma.claimRevision.create({
      data: {
        claimId: req.params.id,
        authorId: authorName ?? voterId,
        authorName: authorName ?? "Anonymous",
        summary: `Reverted to a previous version (from revision ${revision.id.slice(0, 8)})`,
        snapshot: {},
        pending: false,
      },
    }),
    prisma.claimRevert.create({ data: { claimId: req.params.id, revertedBy: voterId } }),
  ]);
  await checkAutoContest(req.params.id);
  res.json({ ok: true });
});

claimsRouter.post("/claims/:id/flag", async (req, res) => {
  const voterId = requireVoterId(req);
  await prisma.claimFlag.create({ data: { claimId: req.params.id, flaggedBy: voterId, reason: req.body?.reason } });
  await checkAutoContest(req.params.id);
  res.status(201).json({ ok: true });
});

claimsRouter.post("/claims/:id/contest", async (req, res) => {
  const { reason } = req.body;
  if (!reason) return res.status(400).json({ error: "reason is required" });
  await enterContested(req.params.id, reason);
  res.json({ ok: true });
});

// --- voices: public pieces that make the argument, rated like claims ----------

const VOICE_STANCES = ["SUPPORTS", "CONTRADICTS", "MIXED"];

claimsRouter.post("/claims/:id/voices", async (req, res) => {
  const { title, outlet, author, url, kind, stance, publishedOn, adds, isNew } = req.body;
  if (!title || !outlet || !url || !stance) {
    return res.status(400).json({ error: "title, outlet, url and stance are required" });
  }
  if (!VOICE_STANCES.includes(stance)) return res.status(400).json({ error: "stance must be SUPPORTS, CONTRADICTS or MIXED" });
  if (!/^https?:\/\//.test(url)) return res.status(400).json({ error: "url must start with http:// or https://" });
  if (publishedOn && !/^\d{4}-\d{2}-\d{2}$/.test(publishedOn)) return res.status(400).json({ error: "publishedOn must be YYYY-MM-DD" });
  const voice = await prisma.voice.create({
    data: {
      claimId: req.params.id,
      title,
      outlet,
      author: author || null,
      url,
      kind: kind || "article",
      stance,
      publishedOn: publishedOn ? new Date(publishedOn) : null,
      adds: adds || null,
      isNew: !!adds && isNew === true,
    },
  });
  res.status(201).json(voice);
});

claimsRouter.delete("/claims/:id/voices/:voiceId", async (req, res) => {
  await prisma.voiceVote.deleteMany({ where: { voiceId: req.params.voiceId } });
  await prisma.voice.delete({ where: { id: req.params.voiceId } });
  res.status(204).end();
});

// One article can be attached to several claims. A rating is of the article, so it counts wherever the article appears.
claimsRouter.post("/voices/:id/vote", async (req, res) => {
  const voterId = requireVoterId(req);
  const { agree, wellConstructed, newArgument } = req.body;
  const voice = await prisma.voice.findUnique({ where: { id: req.params.id }, select: { url: true } });
  if (!voice) return res.status(404).json({ error: "Voice not found" });
  const vote = {
    agree: !!agree,
    wellConstructed: !!wellConstructed,
    newArgument: typeof newArgument === "boolean" ? newArgument : null,
  };
  const same = await prisma.voice.findMany({ where: { url: voice.url }, select: { id: true } });
  await prisma.$transaction(
    same.map(({ id: voiceId }) =>
      prisma.voiceVote.upsert({
        where: { voiceId_voterId: { voiceId, voterId } },
        create: { voiceId, voterId, ...vote },
        update: vote,
      }),
    ),
  );
  res.json(vote);
});

claimsRouter.post("/claims/:id/evidence", async (req, res) => {
  const { type, citation, url } = req.body;
  if (!type || !citation) return res.status(400).json({ error: "type and citation are required" });
  // Evidence URLs are rendered as links; only web schemes are accepted.
  if (url && !/^https?:\/\//.test(String(url))) return res.status(400).json({ error: "url must start with http:// or https://" });
  const item = await prisma.evidenceItem.create({ data: { claimId: req.params.id, type, citation, url: url || null } });
  res.status(201).json(item);
});

claimsRouter.delete("/claims/:id/evidence/:evidenceId", async (req, res) => {
  await prisma.evidenceItem.delete({ where: { id: req.params.evidenceId } });
  res.status(204).end();
});
