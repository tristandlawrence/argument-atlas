"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/authClient";
import { OAUTH_PROVIDER_LABELS } from "@/lib/demographicOptions";
import { API_URL } from "@/lib/apiUrl";
import styles from "./OAuthButtonRow.module.css";

type ProviderInfo = { id: string; enabled: boolean };

/** Sign-in with another account, for the providers that are switched on. Nothing is shown until one is. */
export function OAuthButtonRow() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);

  useEffect(() => {
    fetch(`${API_URL}/auth-info/providers`)
      .then((res) => res.json())
      .then((all: ProviderInfo[]) => setProviders(all.filter((p) => p.enabled)))
      .catch(() => {});
  }, []);

  return providers.map((provider) => (
    <button
      key={provider.id}
      type="button"
      className={styles.button}
      onClick={() => authClient.signIn.social({ provider: provider.id as never, callbackURL: `${window.location.origin}/` })}
    >
      Continue with {OAUTH_PROVIDER_LABELS[provider.id] ?? provider.id}
    </button>
  ));
}
