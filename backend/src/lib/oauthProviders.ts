import { createPrivateKey, sign } from "node:crypto";
import type { BetterAuthOptions } from "better-auth";
import { siteUrl, skipEmailVerification } from "./authEnv.ts";
import { STUBS_ON } from "./oauthStubs.ts";

type SocialProviders = NonNullable<BetterAuthOptions["socialProviders"]>;

// Every provider we intend to support, in the order the site shows them, with
// the settings each needs. How to get them: docs/sign-in-providers.md.
const SETTINGS = {
  google: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  microsoft: ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"],
  apple: ["APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"],
  facebook: ["FACEBOOK_CLIENT_ID", "FACEBOOK_CLIENT_SECRET"],
  twitter: ["TWITTER_CLIENT_ID", "TWITTER_CLIENT_SECRET"],
  discord: ["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET"],
  reddit: ["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET"],
} as const;

export type OAuthProvider = keyof typeof SETTINGS;
export const OAUTH_PROVIDERS = Object.keys(SETTINGS) as OAuthProvider[];
export const isOAuthProvider = (id: string): id is OAuthProvider => Object.hasOwn(SETTINGS, id);

/** Where a provider sends people back to. It has to be registered with the provider exactly. */
export const callbackUrl = (id: OAuthProvider) => `${siteUrl}/api/auth/callback/${id}`;

const missing = (id: OAuthProvider) => SETTINGS[id].filter((name) => !process.env[name]);

/** "live" has real credentials, "stub" is the local stand-in, "off" is not offered. */
export function providerStatus(id: OAuthProvider): "live" | "stub" | "off" {
  if (missing(id).length === 0) return "live";
  return STUBS_ON ? "stub" : "off";
}

/**
 * These can hand over an address its owner never confirmed, so it is confirmed
 * by email before the account can be used. Google, Apple and X only give
 * confirmed ones, and Reddit gives none.
 */
export const mustConfirmEmail = (id: OAuthProvider) => !skipEmailVerification && ["microsoft", "facebook", "discord"].includes(id);

/**
 * Apple has no fixed secret. It wants a short-lived token signed with the
 * private key, so a new one is made each time it is needed.
 */
export function appleClientSecret(clientId: string, teamId: string, keyId: string, privateKey: string, now = Date.now()) {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const iat = Math.floor(now / 1000);
  const body = `${part({ alg: "ES256", kid: keyId })}.${part({ iss: teamId, iat, exp: iat + 300, aud: "https://appleid.apple.com", sub: clientId })}`;
  // In an .env file the key is one line, with \n between its lines.
  const key = createPrivateKey(privateKey.replaceAll("\\n", "\n"));
  return `${body}.${sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

/** Better Auth's settings for the providers that have real credentials. */
export function liveProviders(): SocialProviders {
  const providers: SocialProviders = {};
  for (const id of OAUTH_PROVIDERS) {
    const without = missing(id);
    if (without.length > 0) {
      if (without.length < SETTINGS[id].length) console.warn(`Sign-in with ${id} is not set up: ${without.join(", ")} missing.`);
      continue;
    }
    const [clientId, ...rest] = SETTINGS[id].map((name) => process.env[name]!);
    const requireEmailVerification = mustConfirmEmail(id);
    if (id === "apple") {
      const [teamId, keyId, privateKey] = rest;
      appleClientSecret(clientId, teamId, keyId, privateKey); // Fails now, not at the first sign-in, if the key is unreadable.
      providers.apple = {
        clientId,
        get clientSecret() {
          return appleClientSecret(clientId, teamId, keyId, privateKey);
        },
      };
    } else {
      providers[id] = { clientId, clientSecret: rest[0], requireEmailVerification };
    }
  }
  return providers;
}
