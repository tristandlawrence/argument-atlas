import { betterAuth } from "better-auth";
import { APIError, getOAuthState } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { genericOAuth, twoFactor } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { frontendUrl, siteUrl, skipEmailVerification } from "./authEnv.ts";
import { checkDataUses, SENSITIVE } from "./dataUses.ts";
import { prisma } from "./prisma.ts";
import { sendEmail } from "./email.ts";
import { liveProviders, mustConfirmEmail, OAUTH_PROVIDERS, providerStatus } from "./oauthProviders.ts";
import { stubProvider } from "./oauthStubs.ts";

// Other addresses the same site is opened at, such as a phone's on the same Wi-Fi.
const extraOrigins = process.env.EXTRA_ORIGINS?.split(",").filter(Boolean) ?? [];

const socialProviders = liveProviders();
const stubs = OAUTH_PROVIDERS.filter((id) => providerStatus(id) === "stub").map((id) => stubProvider(id, mustConfirmEmail(id)));
// Apple sends people back with a form post from its own address.
const providerOrigins = socialProviders.apple ? ["https://appleid.apple.com"] : [];

/** Refuses a sensitive answer that arrives without consent to it, whatever the page sent. */
function checkConsent(user: Record<string, unknown>) {
  // "religion:2026-12-24,unionMember:2026-12-24"
  const agreed = String(user.sensitiveConsent ?? "").split(",").map((entry) => entry.split(":")[0]);
  const missing = SENSITIVE.find((key) => user[key] && !agreed.includes(key));
  if (missing) throw new APIError("BAD_REQUEST", { message: "Tick the box to agree before answering that question." });
}

async function checkDetails(user: Record<string, unknown>) {
  checkConsent(user);
  checkDataUses(user);
}

export const auth = betterAuth({
  baseURL: siteUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [frontendUrl, ...extraOrigins, ...providerOrigins],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: !skipEmailVerification,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(user.email, "Reset your Argument Atlas password", `<p><a href="${url}">Reset your password</a></p>`);
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail(user.email, "Verify your Argument Atlas email", `<p><a href="${url}">Verify your email</a></p>`);
    },
    sendOnSignUp: !skipEmailVerification,
  },
  socialProviders,
  // Where a failed sign-in lands if it can't tell which page it started from.
  onAPIError: { errorURL: `${frontendUrl}/sign-in` },
  account: {
    // We only use these to find out who someone is, but they'd open their other account if leaked.
    encryptOAuthTokens: true,
    accountLinking: {
      enabled: true,
      // Signing in with a provider joins the account that has the same email, if both sides
      // have confirmed it: the account here (this setting) and the provider (validateUserInfo).
      requireLocalEmailVerified: !skipEmailVerification,
      // Linking from the account page needs neither, because the owner is already signed in.
      allowDifferentEmails: true,
      trustedProviders: OAUTH_PROVIDERS,
    },
  },
  user: {
    // Someone could put another person's address on a Discord or Microsoft account and get into
    // theirs here, so an address the provider hasn't confirmed never joins an account by itself.
    validateUserInfo: async ({ user, source }) => {
      if (source.action !== "link-account" || user.emailVerified) return;
      const fromAccountPage = (await getOAuthState())?.link;
      if (!fromAccountPage) return { error: "account_not_linked" };
    },
    additionalFields: {
      postcode: { type: "string", required: false },
      state: { type: "string", required: false },
      federalElectorate: { type: "string", required: false },
      stateElectorate: { type: "string", required: false },
      upperHouseElectorate: { type: "string", required: false },
      council: { type: "string", required: false },
      ward: { type: "string", required: false },
      neighbourhood: { type: "string", required: false },
      region: { type: "string", required: false },
      remoteness: { type: "string", required: false },
      areasEdition: { type: "string", required: false },
      gender: { type: "string", required: false },
      ageRange: { type: "string", required: false },
      educationLevel: { type: "string", required: false },
      relationshipStatus: { type: "string", required: false },
      employmentStatus: { type: "string", required: false },
      householdIncome: { type: "string", required: false },
      housingTenure: { type: "string", required: false },
      childrenAtHome: { type: "string", required: false },
      birthplace: { type: "string", required: false },
      homeLanguage: { type: "string", required: false },
      // Kept only with the person's consent to each; see checkConsent.
      federalVote2025: { type: "string", required: false },
      leftRight: { type: "string", required: false },
      religion: { type: "string", required: false },
      indigenousStatus: { type: "string", required: false },
      unionMember: { type: "string", required: false },
      sensitiveConsent: { type: "string", required: false },
      dataUses: { type: "string", required: false },
    },
  },
  databaseHooks: {
    user: { create: { before: checkDetails }, update: { before: checkDetails } },
  },
  plugins: [
    ...(stubs.length ? [genericOAuth({ config: stubs })] : []),
    twoFactor({ issuer: "Argument Atlas" }),
    passkey({ rpID: process.env.PASSKEY_RP_ID ?? "localhost", rpName: "Argument Atlas" }),
  ],
});
