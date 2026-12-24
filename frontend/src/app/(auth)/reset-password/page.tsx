"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/authClient";
import { PasswordField } from "@/components/PasswordField";
import { FormError } from "../FormNotes";
import styles from "../AuthForm.module.css";

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("This reset link is incomplete. Request a new one.");
      return;
    }
    setSubmitting(true);
    const { error: resetError } = await authClient.resetPassword({ newPassword, token });
    setSubmitting(false);
    if (resetError) {
      setError(resetError.message ?? "That reset link is invalid or has expired.");
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/sign-in"), 1500);
  }

  if (done) {
    return (
      <main className={styles.page}>
        <h1 className={styles.heading}>Password updated</h1>
        <p className={styles.subheading}>
          Redirecting you to sign in… <Link href="/sign-in">or click here</Link>.
        </p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <h1 className={`${styles.heading} ${styles.alone}`}>Choose a new password</h1>
      <form className={styles.form} onSubmit={handleSubmit}>
        <PasswordField isNew label="New password" value={newPassword} onChange={setNewPassword} />
        <FormError message={error} />
        <button type="submit" className={styles.primaryButton} disabled={submitting}>
          {submitting ? "Saving…" : "Save new password"}
        </button>
      </form>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
