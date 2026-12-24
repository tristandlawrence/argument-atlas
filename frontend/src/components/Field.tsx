import { useId, type ReactNode } from "react";
import styles from "./Field.module.css";

type FieldProps = { label: string; hint?: ReactNode; children: (props: { id: string; className: string; "aria-describedby"?: string }) => ReactNode };

/** A label, its control and an optional hint, tied together so the label is read out and can be tapped. */
export function Field({ label, hint, children }: FieldProps) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {children({ id, className: styles.control, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && (
        <span className={styles.hint} id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </div>
  );
}
