import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";
import { passkeyClient } from "@better-auth/passkey/client";
import { API_URL } from "./apiUrl";

export const authClient = createAuthClient({
  baseURL: API_URL.replace(/\/api$/, "") + "/api/auth",
  plugins: [twoFactorClient(), passkeyClient()],
});

export const { useSession, signIn, signOut, signUp } = authClient;
