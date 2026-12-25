import type { GenericOAuthConfig } from "better-auth/plugins";
import { siteUrl, stubsAllowed } from "./authEnv.ts";

/**
 * Stand-ins for sign-in providers that have no credentials yet. The real
 * buttons, callback, account and linking code all run; only the provider's own
 * page is replaced, by routes/oauthStub.ts. Real credentials replace a stand-in.
 */
export const STUBS_ON = stubsAllowed(process.env, siteUrl);

export type StubPerson = { email: string | null; emailVerified: boolean };

export const encodePerson = (person: StubPerson) => Buffer.from(JSON.stringify(person)).toString("base64url");

function decodePerson(code: string): StubPerson {
  const { email, emailVerified } = JSON.parse(Buffer.from(code, "base64url").toString());
  return { email: typeof email === "string" ? email : null, emailVerified: emailVerified === true };
}

// Better Auth makes up an address of this kind for X and Reddit accounts that come without one.
const NO_EMAIL_IS_FINE = ["twitter", "reddit"];

export function stubProvider(id: string, requireEmailVerification: boolean): GenericOAuthConfig {
  return {
    providerId: id,
    clientId: "stub",
    authorizationUrl: `${siteUrl}/api/oauth-stub/${id}`,
    requireEmailVerification,
    // The code is the person chosen on the stand-in page, so nothing needs remembering in between.
    getToken: async ({ code }) => ({ accessToken: code }),
    getUserInfo: async ({ accessToken }) => {
      const { email, emailVerified } = decodePerson(accessToken!);
      return {
        id: `stub-${email ?? "no-email"}`,
        name: `Test person (${id})`,
        email: email ?? (NO_EMAIL_IS_FINE.includes(id) ? `stub@${id}.placeholder.invalid` : undefined),
        emailVerified: email !== null && emailVerified,
      };
    },
  };
}
