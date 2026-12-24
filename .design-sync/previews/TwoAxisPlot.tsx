import { TwoAxisPlot } from "frontend";

const dots = [
  { left: 20, top: 30 },
  { left: 55, top: 60 },
  { left: 70, top: 25 },
  { left: 40, top: 75 },
  { left: 60, top: 45 },
];

export function Full() {
  return (
    <div style={{ width: 220 }}>
      <TwoAxisPlot dots={dots} variant="full" />
    </div>
  );
}

export function Mini() {
  return (
    <div style={{ width: 96 }}>
      <TwoAxisPlot dots={dots} variant="mini" />
    </div>
  );
}
