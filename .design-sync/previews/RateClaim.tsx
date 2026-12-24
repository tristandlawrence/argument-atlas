import { RateClaim } from "frontend";

const votes = {
  raterCount: 128,
  agreePct: 63,
  wellConstructedPct: 71,
  scatter: [
    { left: 20, top: 30 },
    { left: 45, top: 60 },
    { left: 70, top: 25 },
    { left: 55, top: 80 },
    { left: 30, top: 55 },
  ],
};

export function Default() {
  return (
    <div style={{ maxWidth: 640 }}>
      <RateClaim claimId="c1" votes={votes} onMutated={() => {}} />
    </div>
  );
}

const noVotes = { raterCount: 0, agreePct: null, wellConstructedPct: null, scatter: [] };

export function NoVotesYet() {
  return (
    <div style={{ maxWidth: 640 }}>
      <RateClaim claimId="c2" votes={noVotes} onMutated={() => {}} />
    </div>
  );
}
