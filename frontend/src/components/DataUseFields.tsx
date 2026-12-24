import { ALL_USES, DATA_USES, readUses, writeUses, type DataUse, type UseChoices } from "@/lib/dataUses";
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

/** Chooses what details can be used for: once for everything, then differently for any one of `details`. Sensitive ones are always chosen apart. */
export function DataUseFields({ value, onChange, details = [] }: { value: string; onChange: (next: string) => void; details?: Detail[] }) {
  const choices = readUses(value);
  const save = (next: Partial<UseChoices>) => onChange(writeUses({ ...choices, ...next }));
  const ordinary = details.filter((d) => !d.sensitive);
  const sensitive = details.filter((d) => d.sensitive);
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
        <strong>Nobody outside Argument Atlas ever gets your answers.</strong> Research means being counted in group results, and only in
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
    </div>
  );
}
