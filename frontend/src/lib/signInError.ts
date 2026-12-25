import { useSyncExternalStore } from "react";

// Codes come from Better Auth, or from the provider itself.
const MESSAGES: Record<string, string> = {
  access_denied: "Sign-in was cancelled.",
  account_not_linked: "You already have an account with that email, but we couldn’t confirm it’s yours. Sign in the way you usually do, then link this one from your account page.",
  email_not_verified: "Check your email for a link to confirm your address, then sign in again.",
  email_not_found: "That account didn’t share an email address. Allow it to share one, or sign up with your email.",
  account_already_linked_to_different_user: "That account is already linked to someone else’s account here.",
  FAILED_TO_UNLINK_LAST_ACCOUNT: "This is your only way to sign in, so it can’t be unlinked.",
  SESSION_NOT_FRESH: "For your security, sign out and back in before changing this.",
};

export const signInErrorMessage = (code: string | undefined) => MESSAGES[code ?? ""] ?? "That didn’t work. Please try again.";

const never = () => () => {};

/** What went wrong at a sign-in provider, which sends people back with ?error= in the address. */
export function useSignInError() {
  const search = useSyncExternalStore(never, () => window.location.search, () => "");
  const code = new URLSearchParams(search).get("error");
  return code ? signInErrorMessage(code) : null;
}
