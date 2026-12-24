import { EvidenceBadge } from "frontend";

export function Strong() {
  return <EvidenceBadge evidenceStrength="STRONG" />;
}

export function Moderate() {
  return <EvidenceBadge evidenceStrength="MODERATE" />;
}

export function Weak() {
  return <EvidenceBadge evidenceStrength="WEAK" />;
}

export function NoEvidence() {
  return <EvidenceBadge evidenceStrength="NONE" />;
}
