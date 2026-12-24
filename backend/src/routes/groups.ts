import { Router } from "express";
import { prisma } from "../lib/prisma.ts";
import { GROUP_REF } from "./claims.ts";

export const groupsRouter = Router();

const CLAIM_REF = { slug: true, title: true, tags: true, place: true };

/** Every group with a public position, in alphabetical order, with what each has said and its own versions of proposals. */
groupsRouter.get("/groups", async (_req, res) => {
  const groups = await prisma.group.findMany({
    include: {
      branchOf: { select: GROUP_REF },
      branches: { select: GROUP_REF, orderBy: { name: "asc" } },
      positions: { include: { claim: { select: CLAIM_REF } }, orderBy: { claim: { title: "asc" } } },
      proposals: { select: { ...CLAIM_REF, target: true, proposalStatus: true, proposedOn: true, wayOf: { select: { slug: true, title: true } } } },
      voices: { select: { title: true, url: true, author: true, publishedOn: true }, orderBy: { publishedOn: "desc" } },
    },
    orderBy: { name: "asc" },
  });
  res.json(
    groups.map(({ id: _id, branchOfId: _branchOfId, ...g }) => ({
      ...g,
      positions: g.positions.map(({ claim, stance, summary, asOf, sourceTitle, url }) => ({ claim, stance, summary, asOf, sourceTitle, url })),
      proposals: g.proposals.map(({ proposalStatus, ...p }) => ({ ...p, status: proposalStatus })),
      // The same piece can be attached to several claims.
      voices: [...new Map(g.voices.map((v) => [v.url, v])).values()],
    })),
  );
});
