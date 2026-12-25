"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { authClient, useSession } from "@/lib/authClient";
import { DemographicFields, DemographicUses, MoreDemographicFields, NO_DEMOGRAPHICS, type Demographics } from "@/components/DemographicFields";
import { Field } from "@/components/Field";
import { PasswordField } from "@/components/PasswordField";
import { OAUTH_PROVIDER_LABELS } from "@/lib/demographicOptions";
import { API_URL } from "@/lib/apiUrl";
import { signInErrorMessage, useSignInError } from "@/lib/signInError";
import { FormError } from "../FormNotes";
import formStyles from "../AuthForm.module.css";
import styles from "./AccountPage.module.css";

export default function AccountPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !session) router.push("/sign-in");
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <main className={formStyles.pageWide}>
        <p className={formStyles.subheading}>Loading…</p>
      </main>
    );
  }

  // Reddit, and sometimes X, share no address, so the account has a made-up one.
  const noEmail = session.user.email.endsWith(".invalid");

  return (
    <main className={formStyles.pageWide}>
      <div className={styles.masthead}>
        <div>
          <h1 className={formStyles.heading}>Your account</h1>
          <p className={styles.identity}>
            {noEmail ? "No email address" : session.user.email}
            {!noEmail && !session.user.emailVerified && <span className={formStyles.error}> Email not verified</span>}
          </p>
        </div>
        <button
          type="button"
          className={styles.smallButton}
          onClick={async () => {
            await authClient.signOut();
            router.push("/");
          }}
        >
          Sign out
        </button>
      </div>

      <Section title="Two-factor sign-in" note="Asks for a code from your authenticator app as well as your password.">
        <TwoFactorSection />
      </Section>
      <Section title="Passkeys" note="Sign in with your fingerprint, face or device PIN.">
        <PasskeySection />
      </Section>
      <LinkedAccountsSection />
      <Section title="About you" note="All optional. Readers only see totals for groups of 20 or more, never your own answers or votes.">
        <DemographicsSection />
      </Section>
      <Section title="Your values" note="An estimate from how you rate claims. Only you can see it.">
        <Link href="/values" className={formStyles.textLink}>
          See your estimate
        </Link>
      </Section>
    </main>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <div>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <p className={styles.sectionNote}>{note}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

function DemographicsSection() {
  const { data: session } = useSession();
  const user = session?.user as Partial<Demographics> | undefined;
  const [details, setDetails] = useState<Demographics>(() => {
    const keys = Object.keys(NO_DEMOGRAPHICS) as (keyof Demographics)[];
    return Object.fromEntries(keys.map((k) => [k, user?.[k] ?? ""])) as Demographics;
  });
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");

  function change(next: Demographics) {
    setDetails(next);
    setStatus("idle");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await authClient.updateUser(details as never);
    setStatus(error ? "failed" : "saved");
  }

  return (
    <form className={formStyles.form} onSubmit={save}>
      <DemographicFields value={details} onChange={change} />
      <MoreDemographicFields value={details} onChange={change} />
      <DemographicUses each value={details} onChange={change} />
      <button type="submit" className={styles.smallButtonPrimary}>
        Save
      </button>
      {status === "saved" && (
        <p className={formStyles.success} role="status">
          Saved.
        </p>
      )}
      <FormError message={status === "failed" ? "Couldn’t save that. Try again." : null} />
    </form>
  );
}

function TwoFactorSection() {
  const { data: session } = useSession();
  const enabled = !!(session?.user as Record<string, unknown> | undefined)?.twoFactorEnabled;
  const [step, setStep] = useState<"idle" | "password" | "enroll" | "disable">("idle");
  const [password, setPassword] = useState("");
  const [totpUri, setTotpUri] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function startEnroll(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { data, error: enableError } = await authClient.twoFactor.enable({ password, method: "totp", issuer: "Argument Atlas" });
    if (enableError || data.method !== "totp") {
      setError(enableError?.message ?? "Couldn't start 2FA setup.");
      return;
    }
    setTotpUri(data.totpURI);
    setBackupCodes(data.backupCodes);
    setQrDataUrl(await QRCode.toDataURL(data.totpURI));
    setStep("enroll");
  }

  async function disable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error: disableError } = await authClient.twoFactor.disable({ password });
    if (disableError) {
      setError(disableError.message ?? "Couldn’t turn that off.");
      return;
    }
    window.location.reload();
  }

  async function confirmEnroll(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code });
    if (verifyError) {
      setError(verifyError.message ?? "That code didn't match.");
      return;
    }
    setStep("idle");
    window.location.reload();
  }

  return (
    <>
      {step === "idle" && (
        <div className={styles.row}>
          <span className={styles.rowLabel}>{enabled ? "On" : "Off"}</span>
          {!enabled && (
            <button type="button" className={styles.smallButton} onClick={() => setStep("password")}>
              Set up
            </button>
          )}
          {enabled && (
            <button type="button" className={styles.smallButtonDanger} onClick={() => setStep("disable")}>
              Turn off
            </button>
          )}
        </div>
      )}
      {(step === "password" || step === "disable") && (
        <form className={formStyles.form} onSubmit={step === "disable" ? disable : startEnroll}>
          <PasswordField label="Confirm your password" value={password} onChange={setPassword} />
          <FormError message={error} />
          <div className={styles.buttons}>
            <button type="submit" className={step === "disable" ? styles.smallButtonDanger : styles.smallButtonPrimary}>
              {step === "disable" ? "Turn off" : "Continue"}
            </button>
            <button type="button" className={styles.smallButton} onClick={() => setStep("idle")}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {step === "enroll" && (
        <div>
          <p className={formStyles.subheading}>Scan this with your authenticator app, then enter a code to confirm.</p>
          {qrDataUrl && <img src={qrDataUrl} alt="Scan with your authenticator app" className={styles.qrImage} />}
          <p className={styles.setupKey}>{totpUri}</p>
          <div className={styles.backupCodes}>{backupCodes.join("\n")}</div>
          <p className={formStyles.subheading}>Save these backup codes somewhere safe. Each works once if you lose your device.</p>
          <form className={formStyles.form} onSubmit={confirmEnroll}>
            <Field label="6-digit code">
              {(props) => (
                <input
                  {...props}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                  required
                />
              )}
            </Field>
            <FormError message={error} />
            <button type="submit" className={styles.smallButtonPrimary}>
              Confirm and enable
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function PasskeySection() {
  const [passkeys, setPasskeys] = useState<{ id: string; name?: string | null; createdAt?: string | Date }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => authClient.passkey.listUserPasskeys().then(({ data }) => setPasskeys(data ?? []));

  useEffect(() => {
    refresh();
  }, []);

  async function addPasskey() {
    setError(null);
    const { error: addError } = await authClient.passkey.addPasskey({ name: `Passkey ${passkeys.length + 1}` });
    if (addError) {
      setError(addError.message ?? "Couldn't register that passkey.");
      return;
    }
    refresh();
  }

  return (
    <>
      {passkeys.map((pk) => (
        <div className={styles.row} key={pk.id}>
          <div>
            <div className={styles.rowLabel}>{pk.name || "Passkey"}</div>
            {pk.createdAt && <div className={styles.rowMeta}>Added {new Date(pk.createdAt).toLocaleDateString()}</div>}
          </div>
          <button
            type="button"
            className={styles.smallButtonDanger}
            onClick={async () => {
              await authClient.passkey.deletePasskey({ id: pk.id });
              refresh();
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <button type="button" className={styles.smallButton} onClick={addPasskey}>
        Add a passkey
      </button>
      <FormError message={error} />
    </>
  );
}

function LinkedAccountsSection() {
  const [linked, setLinked] = useState<{ id: string; providerId: string }[]>([]);
  const [enabledProviders, setEnabledProviders] = useState<{ id: string; enabled: boolean; stub?: boolean }[]>([]);
  const returned = useSignInError();
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const result = await authClient.listAccounts();
      setLinked(result.data ?? []);
    }
    load();
    fetch(`${API_URL}/auth-info/providers`)
      .then((res) => res.json())
      .then(setEnabledProviders);
  }, []);

  // A provider that is not switched on yet is no use to anyone here.
  const offered = enabledProviders.filter((p) => p.enabled || linked.some((a) => a.providerId === p.id));
  if (offered.length === 0) return null;

  return (
    <Section title="Linked accounts" note="Other accounts you can sign in with.">
      {offered.map((provider) => {
        const account = linked.find((a) => a.providerId === provider.id);
        return (
          <div className={styles.row} key={provider.id}>
            <span className={styles.rowLabel}>
              {OAUTH_PROVIDER_LABELS[provider.id]}
              {provider.stub && " (test)"}
            </span>
            {account ? (
              <button
                type="button"
                className={styles.smallButtonDanger}
                onClick={async () => {
                  const { error } = await authClient.unlinkAccount({ accountId: account.id });
                  if (error) setFailed(signInErrorMessage(error.code));
                  else {
                    window.history.replaceState(null, "", "/account"); // Drops any ?error= from before.
                    window.location.reload();
                  }
                }}
              >
                Unlink
              </button>
            ) : (
              <button
                type="button"
                className={styles.smallButton}
                onClick={async () => {
                  const here = `${window.location.origin}/account`;
                  const { error } = await authClient.linkSocial({ provider: provider.id as never, callbackURL: here, errorCallbackURL: here });
                  setFailed(error ? signInErrorMessage(error.code) : null);
                }}
              >
                Link
              </button>
            )}
          </div>
        );
      })}
      <FormError message={failed ?? returned} />
    </Section>
  );
}
