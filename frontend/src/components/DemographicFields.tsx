import { Field } from "./Field";
import { DataUseFields } from "./DataUseFields";
import { AreaFields } from "./AreaFields";
import { readUses, writeUses } from "@/lib/dataUses";
import { NO_AREAS, type Areas } from "@/lib/areas";
import * as options from "@/lib/demographicOptions";
import styles from "./DemographicFields.module.css";

type Question<Key extends string> = { key: Key; label: string; options: readonly string[] };
const questions = <Key extends string>(list: Question<Key>[]) => list;

const BASIC = questions([
  { key: "gender", label: "Gender", options: options.GENDER_OPTIONS },
  { key: "ageRange", label: "Age range", options: options.AGE_RANGE_OPTIONS },
  { key: "educationLevel", label: "Education level", options: options.EDUCATION_LEVEL_OPTIONS },
  { key: "relationshipStatus", label: "Relationship status", options: options.RELATIONSHIP_STATUS_OPTIONS },
]);

const MORE = questions([
  { key: "employmentStatus", label: "Work", options: options.EMPLOYMENT_OPTIONS },
  { key: "householdIncome", label: "Household income a year, before tax", options: options.HOUSEHOLD_INCOME_OPTIONS },
  { key: "housingTenure", label: "Your home", options: options.HOUSING_OPTIONS },
  { key: "childrenAtHome", label: "Children under 18 at home", options: options.CHILDREN_OPTIONS },
  { key: "birthplace", label: "Where you were born", options: options.BIRTHPLACE_OPTIONS },
  { key: "homeLanguage", label: "Language spoken at home", options: options.LANGUAGE_OPTIONS },
]);

const SENSITIVE = questions([
  { key: "federalVote2025", label: "Who you voted for first in the House of Representatives in 2025", options: options.FEDERAL_VOTE_OPTIONS },
  { key: "leftRight", label: "Where you sit in politics, from left to right", options: options.LEFT_RIGHT_OPTIONS },
  { key: "religion", label: "Religion", options: options.RELIGION_OPTIONS },
  { key: "indigenousStatus", label: "Aboriginal or Torres Strait Islander", options: options.INDIGENOUS_OPTIONS },
  { key: "unionMember", label: "Union member", options: options.UNION_OPTIONS },
]);
const AGREE: Record<(typeof SENSITIVE)[number]["key"], string> = {
  federalVote2025: "I agree to Argument Atlas storing how I voted",
  leftRight: "I agree to Argument Atlas storing where I sit in politics",
  religion: "I agree to Argument Atlas storing my religion",
  indigenousStatus: "I agree to Argument Atlas storing whether I’m Aboriginal or Torres Strait Islander",
  unionMember: "I agree to Argument Atlas storing whether I’m in a union",
};

type AnswerKey = (typeof BASIC | typeof MORE | typeof SENSITIVE)[number]["key"];
/** sensitiveConsent lists what they agreed to and when: "religion:2026-12-24,unionMember:2026-12-24". */
export type Demographics = Areas & Record<AnswerKey | "sensitiveConsent" | "dataUses", string>;

export const NO_DEMOGRAPHICS = {
  ...NO_AREAS,
  ...Object.fromEntries([...BASIC, ...MORE, ...SENSITIVE].map((q) => [q.key, ""])),
  sensitiveConsent: "",
  dataUses: "",
} as Demographics;

type FieldsProps = { value: Demographics; onChange: (next: Demographics) => void };

function Choice({ question, value, onChange }: FieldsProps & { question: Question<AnswerKey> }) {
  return (
    <Field label={question.label}>
      {(props) => (
        <select {...props} value={value[question.key]} onChange={(e) => onChange({ ...value, [question.key]: e.target.value })}>
          <option value="">Prefer not to say</option>
          {question.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** The optional details behind the aggregate breakdowns; the same fields at sign-up and on the account page. */
export function DemographicFields(props: FieldsProps) {
  return (
    <>
      <AreaFields value={props.value} onChange={(areas) => props.onChange({ ...props.value, ...areas })} />
      {BASIC.map((q) => (
        <Choice key={q.key} question={q} {...props} />
      ))}
    </>
  );
}

/** What the details can be used for. With `each`, any detail they have given can be set apart from the rest. */
export function DemographicUses({ value, onChange, each }: FieldsProps & { each?: boolean }) {
  const details = [
    ...(value.state ? [{ key: "where", label: "Where you live" }] : []),
    ...[...BASIC, ...MORE].filter((q) => value[q.key]),
    ...SENSITIVE.filter((q) => value[q.key]).map((q) => ({ ...q, sensitive: true })),
  ];
  return <DataUseFields value={value.dataUses} details={each ? details : undefined} onChange={(dataUses) => onChange({ ...value, dataUses })} />;
}

/** The rest of what Australian pollsters ask. On the account page only, so that sign-up stays short. */
export function MoreDemographicFields(props: FieldsProps) {
  const { value, onChange } = props;
  const consents = value.sensitiveConsent.split(",").filter(Boolean);
  const agreedTo = (key: string) => consents.some((c) => c.startsWith(`${key}:`));

  function agreeToAll() {
    const today = new Date().toISOString().slice(0, 10);
    const missing = SENSITIVE.filter((q) => !agreedTo(q.key)).map((q) => `${q.key}:${today}`);
    onChange({ ...value, sensitiveConsent: [...consents, ...missing].join(",") });
  }

  function agree(key: AnswerKey, agreed: boolean) {
    const others = consents.filter((c) => !c.startsWith(`${key}:`));
    const next = agreed ? [...others, `${key}:${new Date().toISOString().slice(0, 10)}`] : others;
    if (agreed) return onChange({ ...value, sensitiveConsent: next.join(",") });
    // Taking consent back takes the answer, and what it could be used for, with it.
    const { uses, except } = readUses(value.dataUses);
    const kept = Object.fromEntries(Object.entries(except).filter(([k]) => k !== key));
    onChange({ ...value, sensitiveConsent: next.join(","), [key]: "", dataUses: writeUses({ uses, except: kept }) });
  }

  return (
    <>
      {MORE.map((q) => (
        <Choice key={q.key} question={q} {...props} />
      ))}
      <div className={styles.sensitive}>
        <h3>Sensitive questions</h3>
        <p>The law gives these extra protection, so each one stays closed until you agree to it. Untick a box to delete that answer.</p>
        {SENSITIVE.some((q) => !agreedTo(q.key)) && (
          <button type="button" onClick={agreeToAll}>
            Agree to all five and show the questions
          </button>
        )}
      </div>
      {SENSITIVE.map((q) => (
        <div className={styles.question} key={q.key}>
          <label className={styles.agree}>
            <input type="checkbox" checked={agreedTo(q.key)} onChange={(e) => agree(q.key, e.target.checked)} />
            {AGREE[q.key]}
          </label>
          {agreedTo(q.key) && <Choice question={q} {...props} />}
        </div>
      ))}
    </>
  );
}
