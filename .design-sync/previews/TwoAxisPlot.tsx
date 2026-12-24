import { TwoAxisPlot } from "frontend";

const positions = [
  { agree: 1, well: 4, count: 2 },
  { agree: 2, well: 4, count: 3 },
  { agree: 3, well: 3, count: 1 },
  { agree: 4, well: 4, count: 5 },
  { agree: 5, well: 2, count: 1 },
];

export function Full() {
  return (
    <div style={{ width: 220 }}>
      <TwoAxisPlot positions={positions} variant="full" />
    </div>
  );
}

export function Mini() {
  return (
    <div style={{ width: 96 }}>
      <TwoAxisPlot positions={positions} variant="mini" />
    </div>
  );
}

export function Card() {
  return (
    <div style={{ width: 320 }}>
      <TwoAxisPlot positions={positions} variant="card" />
    </div>
  );
}
