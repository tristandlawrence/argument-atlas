import { Field } from "./Field";
import { PostcodeElectorateField } from "./PostcodeElectorateField";
import { AGE_RANGE_OPTIONS, EDUCATION_LEVEL_OPTIONS, GENDER_OPTIONS, RELATIONSHIP_STATUS_OPTIONS } from "@/lib/demographicOptions";

export type Demographics = {
  postcode: string;
  state: string;
  federalElectorate: string;
  gender: string;
  ageRange: string;
  educationLevel: string;
  relationshipStatus: string;
};

export const NO_DEMOGRAPHICS: Demographics = {
  postcode: "",
  state: "",
  federalElectorate: "",
  gender: "",
  ageRange: "",
  educationLevel: "",
  relationshipStatus: "",
};

const CHOICES: { key: "gender" | "ageRange" | "educationLevel" | "relationshipStatus"; label: string; options: readonly string[] }[] = [
  { key: "gender", label: "Gender", options: GENDER_OPTIONS },
  { key: "ageRange", label: "Age range", options: AGE_RANGE_OPTIONS },
  { key: "educationLevel", label: "Education level", options: EDUCATION_LEVEL_OPTIONS },
  { key: "relationshipStatus", label: "Relationship status", options: RELATIONSHIP_STATUS_OPTIONS },
];

/** The optional details behind the aggregate breakdowns; the same fields at sign-up and on the account page. */
export function DemographicFields({ value, onChange }: { value: Demographics; onChange: (next: Demographics) => void }) {
  return (
    <>
      <PostcodeElectorateField {...value} onChange={(place) => onChange({ ...value, ...place })} />
      {CHOICES.map((c) => (
        <Field key={c.key} label={c.label}>
          {(props) => (
            <select {...props} value={value[c.key]} onChange={(e) => onChange({ ...value, [c.key]: e.target.value })}>
              <option value="">Prefer not to say</option>
              {c.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          )}
        </Field>
      ))}
    </>
  );
}
