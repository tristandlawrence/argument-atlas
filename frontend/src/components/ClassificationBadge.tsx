"use client";

import Link from "next/link";
import { useState } from "react";
import { Term } from "./Term";
import { CLASSIFICATION_COPY, EVIDENCE_LABEL, TAG_COPY, TYPE_LABEL } from "@/lib/copy";
import styles from "./ClassificationBadge.module.css";
import termStyles from "./Term.module.css";

/**
 * A badge that explains itself on hover or focus and opens its classification
 * page on click. Every place a type or topic appears behaves the same way.
 */
function BadgeLink({
  href,
  tooltip,
  className,
  children,
}: {
  href: string;
  tooltip: string;
  className: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className={termStyles.term}>
      <Link
        href={href}
        className={`${styles.badge} ${className}`}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </Link>
      {open && (
        <span className={`${termStyles.tooltip} ${termStyles.tooltipBelow}`} role="tooltip">
          {tooltip}
          <span className={styles.tooltipHint}>Click to see every claim with this label.</span>
        </span>
      )}
    </span>
  );
}

function sentenceCase(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

const TYPE_CLASS: Record<string, string> = {
  FACT: styles.typeFact,
  OPINION: styles.typeOpinion,
  VALUE: styles.typeValue,
  PROPOSAL: styles.typeProposal,
};

/** `plain` drops the fill, border and capitals, for places where the claim itself should lead. */
export function TypeBadge({ type, plain = false }: { type: string; plain?: boolean }) {
  return (
    <BadgeLink href={`/type/${type.toLowerCase()}`} tooltip={CLASSIFICATION_COPY[type] ?? ""} className={plain ? styles.plain : (TYPE_CLASS[type] ?? "")}>
      {plain ? sentenceCase(type) : (TYPE_LABEL[type]?.toUpperCase() ?? type)}
    </BadgeLink>
  );
}

const EVIDENCE_CLASS: Record<string, string> = {
  STRONG: "strong",
  MODERATE: "moderate",
  WEAK: "weak",
  NONE: "moderate",
};

export function EvidenceBadge({ evidenceStrength, plain = false }: { evidenceStrength: string; plain?: boolean }) {
  const label = EVIDENCE_LABEL[evidenceStrength] ?? evidenceStrength;
  if (plain) return <Term tooltip={CLASSIFICATION_COPY[evidenceStrength] ?? ""}>{sentenceCase(label)}</Term>;
  return (
    <Term tooltip={CLASSIFICATION_COPY[evidenceStrength] ?? ""}>
      <span className={`${styles.badge} ${styles[EVIDENCE_CLASS[evidenceStrength] ?? "moderate"]}`}>
        {label}
      </span>
    </Term>
  );
}

/** Known topics have fixed slots so no two share a colour; unknown tags hash into the same range. */
const TAG_SLOT: Record<string, number> = {
  ENERGY: 0, CLIMATE: 1, HOUSING: 2, TAX: 3, ECONOMY: 4, IMMIGRATION: 5, EDUCATION: 6, LABOUR: 7,
  GOVERNANCE: 8, ENVIRONMENT: 9, TRANSPORT: 10, LOCAL: 11, TECHNOLOGY: 12, DEFENCE: 13, LAW: 14, HEALTH: 15, AGRICULTURE: 16,
};
export const TAG_SLOT_COUNT = 17;

export function tagSlot(tag: string) {
  if (tag in TAG_SLOT) return TAG_SLOT[tag];
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return h % TAG_SLOT_COUNT;
}

export function TagBadge({ tag, plain = false }: { tag: string; plain?: boolean }) {
  const slot = tagSlot(tag);
  return (
    <BadgeLink
      href={`/tag/${encodeURIComponent(tag.toLowerCase())}`}
      tooltip={TAG_COPY[tag] ?? `Claims tagged ${tag}.`}
      className={plain ? styles.plain : `${styles.tag} ${styles[`tag${slot}`]}`}
    >
      {plain ? sentenceCase(tag) : tag}
    </BadgeLink>
  );
}
