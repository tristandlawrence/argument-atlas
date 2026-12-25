import "dotenv/config";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.ts";
import { claimsRouter } from "./routes/claims.ts";
import { groupsRouter } from "./routes/groups.ts";
import { newsRouter } from "./routes/news.ts";
import { connectionsRouter } from "./routes/connections.ts";
import { authInfoRouter } from "./routes/authInfo.ts";
import { oauthStubRouter } from "./routes/oauthStub.ts";
import { myVotesRouter } from "./routes/myVotes.ts";
import { areasRouter } from "./routes/areas.ts";

const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";

app.use(cors({ origin: frontendUrl, credentials: true }));

// Better Auth's handler does its own body parsing and must be mounted
// before express.json() — parsing the body twice leaves it stuck pending.
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use("/api", claimsRouter);
app.use("/api", newsRouter);
app.use("/api", groupsRouter);
app.use("/api", connectionsRouter);
app.use("/api", authInfoRouter);
app.use("/api", oauthStubRouter);
app.use("/api", myVotesRouter);
app.use("/api", areasRouter);

app.use((err: { status?: number; message?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: err.message ?? "Internal server error" });
});

const ready = () => console.log(`API listening on http://localhost:${port}`);
// Without HOST it listens on every network address; scripts/local.mjs keeps it to this computer.
if (process.env.HOST) app.listen(port, process.env.HOST, ready);
else app.listen(port, ready);
