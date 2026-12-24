import { useId, useRef, useState } from "react";
import { Field } from "./Field";
import { API_URL } from "@/lib/apiUrl";
import { AREA_KEYS, agreedAreas, choices, matchAddress, NO_AREAS, splitAddress, type AreaKey, type Areas, type PostcodeAreas } from "@/lib/areas";
import styles from "./AreaFields.module.css";

const LABELS: Record<AreaKey, string> = {
  postcode: "Postcode",
  state: "State or territory",
  federalElectorate: "Federal electorate",
  stateElectorate: "State electorate",
  upperHouseElectorate: "Upper house electorate",
  council: "Council",
  ward: "Council ward",
  neighbourhood: "Census area",
  region: "Capital or rest of state",
  remoteness: "City or regional",
};
/** The ones people know for themselves, and can put right. */
const CORRECTABLE: AreaKey[] = ["federalElectorate", "stateElectorate", "council"];

/**
 * Finds someone's electorates, council and kind of area from their address.
 * The address stays in this component: only the areas are passed on to be saved.
 */
export function AreaFields({ value, onChange }: { value: Areas; onChange: (next: Areas) => void }) {
  const [postcode, setPostcode] = useState("");
  const [suburb, setSuburb] = useState("");
  const [address, setAddress] = useState("");
  const [data, setData] = useState<PostcodeAreas | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A slow answer for an earlier postcode must not replace a later one.
  const latest = useRef("");
  const streetList = useId();

  const match = data && matchAddress(data, suburb, address);
  const suburbs = data ? Object.keys(data.suburbs).sort() : [];
  const { street } = splitAddress(address);
  const streets =
    data && street.length > 1
      ? [...new Set((suburb ? [suburb] : suburbs).flatMap((s) => Object.keys(data.suburbs[s])))]
          .filter((s) => s.toLowerCase().startsWith(street.toLowerCase()))
          .sort()
          .slice(0, 20)
      : [];

  function update(from: PostcodeAreas, nextSuburb: string, nextAddress: string) {
    setSuburb(nextSuburb);
    setAddress(nextAddress);
    onChange(agreedAreas(from, matchAddress(from, nextSuburb, nextAddress).areas));
  }

  async function changePostcode(next: string) {
    setPostcode(next);
    latest.current = next;
    setData(null);
    setError(null);
    setSuburb("");
    setAddress("");
    if (next.length !== 4) return;
    try {
      const res = await fetch(`${API_URL}/areas/${next}`);
      const body = await res.json();
      if (latest.current !== next) return;
      if (!res.ok) return setError(body.error ?? "Couldn’t look up that postcode.");
      setData(body);
      const names = Object.keys(body.suburbs);
      update(body, names.length === 1 ? names[0] : "", "");
    } catch {
      if (latest.current === next) setError("Couldn’t look up that postcode. Try again.");
    }
  }

  const saved = AREA_KEYS.filter((key) => value[key]);

  return (
    <div className={styles.areas}>
      <div className={styles.promise}>
        <p>
          <strong>We never receive your street address.</strong> It’s matched to your electorates here on your device. We keep only your
          postcode and the areas listed below, and never share them individually.
        </p>
      </div>

      <div className={styles.row}>
        <Field label="Postcode">
          {(props) => (
            <input
              {...props}
              autoComplete="postal-code"
              inputMode="numeric"
              maxLength={4}
              value={postcode}
              onChange={(e) => changePostcode(e.target.value.replace(/\D/g, ""))}
            />
          )}
        </Field>
        {data && suburbs.length > 1 && (
          <Field label="Suburb or town">
            {(props) => (
              <select {...props} value={suburb} onChange={(e) => update(data, e.target.value, address)}>
                <option value="">Choose</option>
                {suburbs.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </Field>
        )}
      </div>
      {error && (
        <p className={styles.note} role="alert">
          {error}
        </p>
      )}

      {data && match && suburbs.length > 0 && (
        <Field
          label="Street"
          hint={
            match.street === "needs-number"
              ? "This street crosses a boundary. Add your house number to tell which side you’re on."
              : match.street === "unknown" && !streets.length
                ? "We can’t find that street. Check the spelling, or choose your areas below."
                : "You can leave out the number. We’ll ask if it matters."
          }
        >
          {(props) => (
            <>
              <input
                {...props}
                autoComplete="address-line1"
                list={streetList}
                value={address}
                onChange={(e) => update(data, suburb, e.target.value)}
              />
              <datalist id={streetList}>
                {streets.map((s) => (
                  <option key={s} value={address.slice(0, address.length - street.length) + s} />
                ))}
              </datalist>
            </>
          )}
        </Field>
      )}

      {data &&
        CORRECTABLE.map((key) => {
          const options = choices(data, key);
          return options.length > 0 ? (
            <Field key={key} label={LABELS[key]}>
              {(props) => (
                <select {...props} value={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.value })}>
                  <option value="">Not sure, or prefer not to say</option>
                  {options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              )}
            </Field>
          ) : null;
        })}

      {saved.length > 0 && (
        <div className={styles.kept}>
          <h3>What we keep about where you live</h3>
          <dl>
            {saved.map((key) => (
              <div key={key}>
                <dt>{LABELS[key]}</dt>
                <dd>{value[key]}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={() => {
              changePostcode("");
              onChange(NO_AREAS);
            }}
          >
            Clear these
          </button>
        </div>
      )}
    </div>
  );
}
