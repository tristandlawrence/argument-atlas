"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient";
import { OAuthButtonRow } from "@/components/OAuthButtonRow";
import { Field } from "@/components/Field";
import { PasswordField } from "@/components/PasswordField";
import { IS_STATIC } from "@/lib/static";
import { FormError, ReadOnlyNote } from "../FormNotes";
import styles from "../AuthForm.module.css";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { data, error: signInError } = await authClient.signIn.email({ email, password });
    setSubmitting(false);
    if (signInError) {
      setError(signInError.message ?? "Couldn't sign you in.");
      return;
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setNeedsTotp(true);
      return;
    }
    router.push("/");
  }

  async function handleTotpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error: totpError } = await authClient.twoFactor.verifyTotp({ code: totpCode, trustDevice: true });
    setSubmitting(false);
    if (totpError) {
      setError(totpError.message ?? "That code didn't work.");
      return;
    }
    router.push("/");
  }

  async function handlePasskey() {
    setError(null);
    const { error: passkeyError } = await authClient.signIn.passkey();
    if (passkeyError) {
      setError(passkeyError.message ?? "Passkey sign-in failed.");
      return;
    }
    router.push("/");
  }

  if (needsTotp) {
    return (
      <main className={styles.page}>
        <h1 className={styles.heading}>Enter your code</h1>
        <p className={styles.subheading}>Open your authenticator app and enter the 6-digit code for Argument Atlas.</p>
        <form className={styles.form} onSubmit={handleTotpSubmit}>
          <Field label="6-digit code">
            {(props) => (
              <input
                {...props}
                inputMode="numeric"
                autoComplete="one-time-code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                maxLength={6}
                autoFocus
                required
              />
            )}
          </Field>
          <FormError message={error} />
          <button type="submit" className={styles.primaryButton} disabled={submitting}>
            {submitting ? "Checking…" : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Sign in</h1>
      <p className={styles.subheading}>
        New here? <Link href="/sign-up">Create an account</Link>
      </p>
      <ReadOnlyNote />

      <form className={styles.form} onSubmit={handleSubmit}>
        <Field label="Email">
          {(props) => <input {...props} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />}
        </Field>
        <PasswordField value={password} onChange={setPassword} />
        <FormError message={error} />
        <button type="submit" className={styles.primaryButton} disabled={submitting || IS_STATIC}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
        <Link href="/forgot-password" className={styles.textLink}>
          Forgot your password?
        </Link>
      </form>

      <div className={styles.divider}>or</div>
      <div className={styles.others}>
        <button type="button" className={styles.secondaryButton} onClick={handlePasskey} disabled={IS_STATIC}>
          Use a passkey
        </button>
        <OAuthButtonRow />
      </div>
    </main>
  );
}
