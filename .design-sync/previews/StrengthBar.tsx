import { StrengthBar } from "frontend";

export function Decisive() {
  return <StrengthBar relation="SUPPORTS" weight={7} opacity={1} />;
}

export function Relevant() {
  return <StrengthBar relation="CONTRADICTS" weight={4} opacity={0.65} />;
}

export function Tangential() {
  return <StrengthBar relation="SUPPORTS" weight={2} opacity={0.4} />;
}
