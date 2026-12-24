"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient";
import { OAuthButtonRow } from "@/components/OAuthButtonRow";
import { DemographicFields, DemographicUses, NO_DEMOGRAPHICS } from "@/components/DemographicFields";
import { Field } from "@/components/Field";
import { PasswordField } from "@/components/PasswordField";
import { IS_STATIC } from "@/lib/static";
import { FormError, ReadOnlyNote } from "../FormNotes";
import styles from "../AuthForm.module.css";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [details, setDetails] = useState(NO_DEMOGRAPHICS);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { data, error: signUpError } = await authClient.signUp.email({
      name,
      email,
      password,
      callbackURL: `${window.location.origin}/`,
      // Unanswered questions are left out rather than sent as blanks.
      ...Object.fromEntries(Object.entries(details).filter(([, v]) => v)),
    } as never);
    setSubmitting(false);
    if (signUpError) {
      setError(signUpError.message ?? "Something went wrong signing you up.");
      return;
    }
    // A token means the account is already signed in, with no email to confirm.
    if (data?.token) router.push("/");
    else setDone(true);
  }

  if (done) {
    return (
      <main className={styles.page}>
        <h1 className={styles.heading}>Check your email</h1>
        <p className={styles.subheading}>
          We&rsquo;ve sent a verification link to {email}. Follow it to activate your account, then <Link href="/sign-in">sign in</Link>.
        </p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Create an account</h1>
      <p className={styles.subheading}>
        Rate claims, weigh arguments and edit under your own name. Already have one? <Link href="/sign-in">Sign in</Link>
      </p>
      <ReadOnlyNote />

      <form className={styles.form} onSubmit={handleSubmit}>
        <Field label="Name" hint="Shown beside your edits.">
          {(props) => <input {...props} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />}
        </Field>
        <Field label="Email">
          {(props) => <input {...props} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />}
        </Field>
        <PasswordField isNew value={password} onChange={setPassword} />

        <details className={styles.optional}>
          <summary>
            About you <span>(optional)</span>
          </summary>
          <p className={styles.optionalWhy}>
            Lets the atlas show what matters where you live and, once enough people join, how different groups see an argument. Readers only see totals, never your own votes.
          </p>
          <div className={styles.form}>
            <DemographicFields value={details} onChange={setDetails} />
            <DemographicUses value={details} onChange={setDetails} />
          </div>
        </details>

        <FormError message={error} />
        <button type="submit" className={styles.primaryButton} disabled={submitting || IS_STATIC}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <div className={styles.others}>
        <OAuthButtonRow />
      </div>
    </main>
  );
}
