"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./SourceReader.module.css";

export type SourcePreview = { url: string; title: string; voiceId?: string };

export function SourceReader({
  source,
  ratingLabel,
  onClose,
  children,
}: {
  source: SourcePreview;
  ratingLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const reader = dialog.current;
    reader?.showModal();
    return () => reader?.close();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className={styles.reader}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className={styles.toolbar}>
        <div className={styles.topRow}>
          <h2 className={styles.title} id={titleId}>{source.title}</h2>
          <button type="button" onClick={close} autoFocus className={styles.close}>Close</button>
        </div>
        <div role="group" aria-label={ratingLabel} className={styles.rating}>
          <strong>{ratingLabel}</strong>
          {children}
        </div>
        <p className={styles.hint}>
          <a href={source.url} target="_blank" rel="noopener noreferrer">Open original ↗</a>
          <span>Use this if the page doesn’t load here.</span>
        </p>
      </header>
      <iframe
        className={styles.frame}
        src={source.url}
        title={source.title}
        // Some publishers' pages stay blank unless they can use their own storage. This is safe only because every page
        // shown here comes from another site: one of ours could use it to reach out of the frame.
        sandbox="allow-scripts allow-same-origin allow-popups"
        referrerPolicy="no-referrer"
      />
    </dialog>
  );
}
