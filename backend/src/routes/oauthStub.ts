import { Router } from "express";
import { callbackUrl, isOAuthProvider, providerStatus } from "../lib/oauthProviders.ts";
import { encodePerson } from "../lib/oauthStubs.ts";

/** The page that stands in for a provider's own sign-in page. See lib/oauthStubs.ts. */
export const oauthStubRouter = Router();

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

oauthStubRouter.get("/oauth-stub/:provider", (req, res, next) => {
  const { provider } = req.params;
  if (!isOAuthProvider(provider) || providerStatus(provider) !== "stub") return next();
  const state = String(req.query.state ?? "");
  const { choice } = req.query;

  if (choice) {
    const back = new URL(callbackUrl(provider));
    back.searchParams.set("state", state);
    if (choice === "cancel") back.searchParams.set("error", "access_denied");
    else {
      const email = choice === "no-email" ? null : String(req.query.email ?? "").trim() || null;
      back.searchParams.set("code", encodePerson({ email, emailVerified: choice === "confirmed" }));
    }
    return res.redirect(back.href);
  }

  // Facebook never says an address is confirmed, so a stand-in that did would mislead.
  const confirmed = provider === "facebook" ? "" : `<button name="choice" value="confirmed">Continue with this email</button>`;
  res.type("html").send(`<!doctype html>
<html lang="en">
<meta name="viewport" content="width=device-width">
<title>Test sign-in: ${provider}</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 420px; margin: 48px auto; padding: 0 20px; }
  form, label { display: grid; gap: 10px; }
  input, button { font: inherit; padding: 12px; }
</style>
<h1>Test sign-in: ${provider}</h1>
<p>This stands in for ${provider} until its credentials are set. Nothing is sent to ${provider}.</p>
<form>
  <input type="hidden" name="state" value="${escape(state)}">
  <label>Email <input name="email" type="email" value="${provider}.person@example.com"></label>
  ${confirmed}
  <button name="choice" value="unconfirmed">Continue, but ${provider} hasn’t confirmed the email</button>
  <button name="choice" value="no-email">Continue without sharing an email</button>
  <button name="choice" value="cancel">Cancel</button>
</form>
</html>`);
});
