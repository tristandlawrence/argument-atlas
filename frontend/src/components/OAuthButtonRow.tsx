"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/authClient";
import { OAUTH_PROVIDER_LABELS } from "@/lib/demographicOptions";
import { API_URL } from "@/lib/apiUrl";
import { FormError } from "@/app/(auth)/FormNotes";
import { signInErrorMessage, useSignInError } from "@/lib/signInError";
import styles from "./OAuthButtonRow.module.css";

type ProviderInfo = { id: string; enabled: boolean; stub?: boolean };

/** Sign-in with another account, for the providers that are switched on. Nothing is shown until one is. */
export function OAuthButtonRow() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const returned = useSignInError();
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/auth-info/providers`)
      .then((res) => res.json())
      .then((all: ProviderInfo[]) => setProviders(all.filter((p) => p.enabled)))
      .catch(() => {});
  }, []);

  async function start(provider: string) {
    const { origin } = window.location;
    const { error } = await authClient.signIn.social({ provider: provider as never, callbackURL: `${origin}/`, errorCallbackURL: `${origin}/sign-in` });
    // Without an error the browser is already on its way to the provider.
    setFailed(error ? signInErrorMessage(error.code) : null);
  }

  return (
    <>
      <FormError message={failed ?? returned} />
      {providers.map((provider) => (
        <button key={provider.id} type="button" className={styles.button} onClick={() => start(provider.id)}>
          Continue with {OAUTH_PROVIDER_LABELS[provider.id] ?? provider.id}
          {provider.stub && " (test)"}
        </button>
      ))}
    </>
  );
}
