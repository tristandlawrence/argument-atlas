import { useEffect, useState } from "react";
import { authClient } from "@/lib/authClient";
import { ALL_USES, DATA_USES, readUses, writeUses, type DataUse, type UseChoices } from "@/lib/dataUses";
import { OAUTH_PROVIDER_LABELS } from "@/lib/demographicOptions";
import styles from "./DataUseFields.module.css";

type Detail = { key: string; label: string; sensitive?: boolean };

function UseBoxes({ chosen, onChange, notes }: { chosen: DataUse[]; onChange: (next: DataUse[]) => void; notes?: boolean }) {
  return DATA_USES.map((use) => (
    <label className={styles.use} key={use.key}>
      <input
        type="checkbox"
        checked={chosen.includes(use.key)}
        onChange={(e) => onChange(ALL_USES.filter((key) => (key === use.key ? e.target.checked : chosen.includes(key))))}
      />
      <span>
        {use.label}
        {notes && <small>{use.note}</small>}
      </span>
    </label>
  ));
}

/** Kept for every account, so not a choice. */
const ACCOUNT_DATA = [
  { key: "account", label: "Name and email", use: "Signing in, and your name on your edits" },
  { key: "signIns", label: "IP address and browser at each sign-in", use: "Security" },
  { key: "ratings", label: "Your ratings", use: "Each claim’s overall result, without your name" },
];

/**
 * Every detail someone has given, what it is used for and who can get it. Ticking
 * a use never adds anyone to the last column. A sign-in provider they have used
 * knows only their name, email and that they signed in, so it shows only there.
 */
function AccessTable({ details, choices }: { details: Detail[]; choices: UseChoices }) {
  const [providers, setProviders] = useState<string[]>([]);
  useEffect(() => {
    // Signing in with a password is listed as an account too, and has no label.
    authClient.listAccounts().then(({ data }) => setProviders((data ?? []).flatMap((a) => OAUTH_PROVIDER_LABELS[a.providerId] ?? [])));
  }, []);
  // TODO: link this to the privacy policy once the site has one.
  const us = "Us and our service providers";
  const usesOf = ({ key, sensitive }: Detail) => {
    const uses = choices.except[key] ?? (sensitive ? [] : choices.uses);
    return DATA_USES.filter((u) => uses.includes(u.key)).map((u) => u.label).join(", ") || "Nothing";
  };
  const rows = [...ACCOUNT_DATA, ...details.map((d) => ({ ...d, use: usesOf(d) }))];
  return (
    <div>
      <h3>Who can see what</h3>
      <table className={styles.access}>
        <thead>
          <tr>
            <th scope="col">Detail</th>
            <th scope="col">Used for</th>
            <th scope="col">Integrations and parties authorised to access your individual data</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, use }) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              <td>{use}</td>
              <td>{key === "account" ? [us, ...providers].join(", ") : us}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Ticking a box above never adds anyone to the last column.</p>
    </div>
  );
}

/**
 * Chooses what details can be used for: once for everything, then differently for
 * any one of `details`, which the account page passes. Sensitive ones are always
 * chosen apart.
 */
export function DataUseFields({ value, onChange, details }: { value: string; onChange: (next: string) => void; details?: Detail[] }) {
  const choices = readUses(value);
  const save = (next: Partial<UseChoices>) => onChange(writeUses({ ...choices, ...next }));
  const ordinary = (details ?? []).filter((d) => !d.sensitive);
  const sensitive = (details ?? []).filter((d) => d.sensitive);
  // Allowing or clearing everything leaves the sensitive answers as they are.
  const sensitiveChoices = Object.fromEntries(Object.entries(choices.except).filter(([key]) => sensitive.some((d) => d.key === key)));
  const all = choices.uses.length === ALL_USES.length && !ordinary.some((d) => Object.hasOwn(choices.except, d.key));
  const allSensitive = sensitive.every((d) => choices.except[d.key]?.length === ALL_USES.length);

  function setApart(key: string, apart: boolean) {
    const except = { ...choices.except };
    if (apart) except[key] = choices.uses;
    else delete except[key];
    save({ except });
  }

  return (
    <div className={styles.uses}>
      <div>
        <h3>What can we use your details for?</h3>
        <p>Nothing, until you choose. You can change this at any time on your account page.</p>
      </div>
      <button type="button" className={styles.all} onClick={() => save({ uses: all ? [] : ALL_USES, except: sensitiveChoices })}>
        {all ? "Clear all five uses" : "Allow all five uses"}
      </button>
      <fieldset>
        <legend className={styles.hidden}>Uses for all your details</legend>
        <UseBoxes notes chosen={choices.uses} onChange={(uses) => save({ uses })} />
      </fieldset>
      <p>
        <strong>No party, company or researcher ever gets your individual answers.</strong> Research means being counted in group results, and only in
        groups of at least 20 people who all allowed that use. Your ratings still count in each claim’s overall result, without your name.
      </p>
      {ordinary.length > 0 && (
        <details className={styles.apart}>
          <summary>Choose differently for some details</summary>
          {ordinary.map(({ key, label }) => {
            const apart = Object.hasOwn(choices.except, key);
            return (
              <fieldset key={key}>
                <legend>{label}</legend>
                <label className={styles.use}>
                  <input type="checkbox" checked={!apart} onChange={(e) => setApart(key, !e.target.checked)} />
                  <span>Same as above</span>
                </label>
                {apart && (
                  <div className={styles.own}>
                    <UseBoxes chosen={choices.except[key]} onChange={(uses) => save({ except: { ...choices.except, [key]: uses } })} />
                  </div>
                )}
              </fieldset>
            );
          })}
        </details>
      )}
      {sensitive.length > 0 && (
        <div className={styles.apart}>
          <h3>Your sensitive answers</h3>
          <p>The choices above don’t cover these. They’re used for nothing until you allow it here.</p>
          <button
            type="button"
            className={styles.all}
            onClick={() => save({ except: { ...choices.except, ...Object.fromEntries(sensitive.map((d) => [d.key, allSensitive ? [] : ALL_USES])) } })}
          >
            {allSensitive ? "Clear all for these" : "Allow all five uses for these too"}
          </button>
          {sensitive.map(({ key, label }) => (
            <details key={key}>
              <summary>
                {label} <span>({choices.except[key]?.length ?? 0} of 5 allowed)</span>
              </summary>
              <UseBoxes chosen={choices.except[key] ?? []} onChange={(uses) => save({ except: { ...choices.except, [key]: uses } })} />
            </details>
          ))}
        </div>
      )}
      {details && <AccessTable details={details} choices={choices} />}
    </div>
  );
}
