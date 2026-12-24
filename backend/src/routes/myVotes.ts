import { Router } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.ts";
import { prisma } from "../lib/prisma.ts";

export const myVotesRouter = Router();

// The signed-in person's own ratings, so lists can hold back results they haven't earned yet and the values page can
// estimate from them. Only ever the reader's own: no route returns anyone else's.
// This reads the session, not x-voter-id, which anyone could send with someone else's id.
myVotesRouter.get("/my-votes", async (req, res) => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) return res.json([]);
  const votes = await prisma.claimVote.findMany({ where: { voterId: session.user.id }, select: { claimId: true, agree: true, wellConstructed: true } });
  res.set("Cache-Control", "no-store").json(votes);
});
