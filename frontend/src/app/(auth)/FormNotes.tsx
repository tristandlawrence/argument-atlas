import { IS_STATIC } from "@/lib/static";
import styles from "./AuthForm.module.css";

/** What went wrong, read out as soon as it appears. */
export function FormError({ message }: { message: string | null }) {
  return message ? (
    <p className={styles.error} role="alert">
      {message}
    </p>
  ) : null;
}

export function ReadOnlyNote() {
  return IS_STATIC ? <p className={styles.note}>Accounts are off on this read-only copy.</p> : null;
}
