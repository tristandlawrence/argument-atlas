import "dotenv/config";

/** The address accounts work at. Sign-in providers send people back to it. */
export const siteUrl = (process.env.BETTER_AUTH_URL ?? "http://localhost:4000").replace(/\/$/, "");
export const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";

const production = process.env.NODE_ENV === "production";

// Only for running on one computer, where there is no email to confirm with.
export const skipEmailVerification = process.env.SKIP_EMAIL_VERIFICATION === "true" && !production;

/** Stand-ins let anyone in as anyone new, so they need asking for and only ever run on one computer. */
export function stubsAllowed(env: NodeJS.ProcessEnv, url: string) {
  return env.OAUTH_STUBS === "true" && env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
}
