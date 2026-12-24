"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/authClient";
import { OAUTH_PROVIDER_LABELS } from "@/lib/demographicOptions";
import styles from "./OAuthButtonRow.module.css";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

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
