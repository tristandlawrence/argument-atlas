import { Router } from "express";
import { OAUTH_PROVIDERS, providerStatus } from "../lib/oauthProviders.ts";

export const authInfoRouter = Router();

authInfoRouter.get("/auth-info/providers", (_req, res) => {
  res.json(
    OAUTH_PROVIDERS.map((id) => {
      const status = providerStatus(id);
      return { id, enabled: status !== "off", stub: status === "stub" };
    })
  );
});
