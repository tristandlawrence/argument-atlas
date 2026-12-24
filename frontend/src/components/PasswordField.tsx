"use client";

import { useState } from "react";
import { Field } from "./Field";
import styles from "./PasswordField.module.css";

/** A password box that can be read back, which matters most on a phone keyboard. */
export function PasswordField({
  label = "Password",
  value,
  onChange,
  isNew = false,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  /** Choosing a password rather than entering one: sets the length rule and lets password managers suggest one. */
  isNew?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <Field label={label} hint={isNew ? "At least 8 characters." : undefined}>
      {(props) => (
        <span className={styles.wrap}>
          <input
            {...props}
            className={`${props.className} ${styles.input}`}
            type={shown ? "text" : "password"}
            autoComplete={isNew ? "new-password" : "current-password"}
            minLength={isNew ? 8 : undefined}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required
          />
          <button type="button" className={styles.toggle} aria-pressed={shown} aria-label="Show password" onClick={() => setShown(!shown)}>
            {shown ? "Hide" : "Show"}
          </button>
        </span>
      )}
    </Field>
  );
}
