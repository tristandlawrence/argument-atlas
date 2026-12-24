import { ScoreBar } from "frontend";

export function Default() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 260 }}>
      <ScoreBar label="People agree" tooltip="Share of raters who agree the claim is true." pct={72} />
      <ScoreBar label="Well made" tooltip="Share of raters who judge the claim argued properly." pct={54} />
    </div>
  );
}

export function NoData() {
  return (
    <div style={{ width: 260 }}>
      <ScoreBar label="People agree" tooltip="Share of raters who agree the claim is true." pct={null} />
    </div>
  );
}

export function Extremes() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 260 }}>
      <ScoreBar label="Well made" tooltip="Almost everyone agrees." pct={97} />
      <ScoreBar label="Well made" tooltip="Almost no one agrees." pct={4} />
    </div>
  );
}
