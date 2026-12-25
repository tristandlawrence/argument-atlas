import assert from "node:assert/strict";
import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";
import { test } from "node:test";
import { stubsAllowed } from "./authEnv.ts";
import { appleClientSecret, OAUTH_PROVIDERS, providerStatus } from "./oauthProviders.ts";

const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

test("Apple's secret is signed the way Apple checks it", () => {
  // As it is written on one line of an .env file.
  const secret = appleClientSecret("org.example.web", "TEAM", "KEY", pem.trim().replaceAll("\n", "\\n"), 1_800_000_000_000);
  const [header, claims, signature] = secret.split(".");
  const read = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString());
  assert.deepEqual(read(header), { alg: "ES256", kid: "KEY" });
  assert.deepEqual(read(claims), { iss: "TEAM", iat: 1_800_000_000, exp: 1_800_000_300, aud: "https://appleid.apple.com", sub: "org.example.web" });
  const key = createPublicKey(privateKey);
  assert.ok(verify("sha256", Buffer.from(`${header}.${claims}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")));
});

test("stand-ins only run when asked for, on this computer, outside production", () => {
  const local = "http://localhost:3000";
  assert.equal(stubsAllowed({ OAUTH_STUBS: "true" }, local), true);
  assert.equal(stubsAllowed({}, local), false);
  assert.equal(stubsAllowed({ OAUTH_STUBS: "true", NODE_ENV: "production" }, local), false);
  assert.equal(stubsAllowed({ OAUTH_STUBS: "true" }, "https://atlas.example"), false);
  assert.equal(stubsAllowed({ OAUTH_STUBS: "true" }, "https://localhost.atlas.example"), false);
});

test("a provider is live only with all of its settings", (t) => {
  t.after(() => ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"].forEach((name) => delete process.env[name]));
  process.env.GOOGLE_CLIENT_ID = "id";
  delete process.env.GOOGLE_CLIENT_SECRET;
  assert.notEqual(providerStatus("google"), "live");
  process.env.GOOGLE_CLIENT_SECRET = "secret";
  assert.equal(providerStatus("google"), "live");
  assert.equal(OAUTH_PROVIDERS.length, 7);
});
