import { Router } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.ts";
import { prisma } from "../lib/prisma.ts";

export const myVotesRouter = Router();

// Which claims the signed-in person has rated, so lists can hold back results they haven't earned yet.
// This reads the session, not x-voter-id, which anyone could send with someone else's id.
myVotesRouter.get("/my-votes", async (req, res) => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) return res.json([]);
  const votes = await prisma.claimVote.findMany({ where: { voterId: session.user.id }, select: { claimId: true } });
  res.json(votes.map((v) => v.claimId));
});
