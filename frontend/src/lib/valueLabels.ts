/**
 * What agreeing with a claim suggests about someone's values. An AI (Claude) wrote these labels from the claims' own
 * words, for an editor to check. Nobody's ratings were used to write them.
 *
 * Rules, so that the next label is made the same way:
 * - Facts are never labelled. Accepting a fact is not a value.
 * - A claim is labelled only if a person's values would plausibly move their answer. When in doubt, leave it out.
 * - 1 means the claim is close to a statement of the value; 0.5 means it only hints at it.
 * - A value needs claims from at least two debates. Otherwise it is an opinion on one debate under a grander name.
 *
 * Keyed by slug. Where a claim was retitled, its old and new slugs are both listed. A claim that isn't here still counts towards how someone rates, but not towards their values.
 */

export const VALUES = [
  {
    id: "market",
    low: { name: "Government steps in", phrase: "government stepping in" },
    high: { name: "Markets decide", phrase: "letting markets decide" },
  },
  {
    id: "nature",
    low: { name: "Protect nature first", phrase: "protecting nature first" },
    high: { name: "Build sooner", phrase: "building sooner" },
  },
  {
    id: "invest",
    low: { name: "Ask more of investors", phrase: "asking more of investors" },
    high: { name: "Reward investing", phrase: "rewarding investment" },
  },
  {
    id: "border",
    low: { name: "Open to the world", phrase: "staying open to the world" },
    high: { name: "Tighter limits", phrase: "tighter limits on migration and foreign money" },
  },
] as const;

export type ValueId = (typeof VALUES)[number]["id"];

export type ValueLabel = {
  debate: string;
  /** Towards the low end is negative, towards the high end positive. */
  pull: Partial<Record<ValueId, -1 | -0.5 | 0.5 | 1>>;
};

const PARKING = "parking";
const GAS = "gas";
const NUCLEAR = "nuclear power";
const ENVIRONMENT = "environment law";
const GEARING = "negative gearing";
const MIGRATION = "migration";

export const VALUE_LABELS: Record<string, ValueLabel> = {
  "councils-should-abolish-minimum-parking-requirements-for-new-housing": { debate: PARKING, pull: { market: 1 } },
  "car-spaces-could-be-sold-separately-from-apartments-so-that-only-buyers-who-want": { debate: PARKING, pull: { market: 0.5 } },
  "developers-still-build-parking-where-buyers-want-it-minimums-only-bind-where-dem": { debate: PARKING, pull: { market: 1 } },
  "without-minimums-residents-cars-spill-onto-surrounding-streets-and-crowd-out-exi": { debate: PARKING, pull: { market: -0.5 } },

  "the-east-coast-gas-reservation-scheme-starting-in-july-2027-will-materially-lowe": { debate: GAS, pull: { market: -0.5 } },
  "the-east-coast-gas-reservation-scheme-starting-in-january-2028-will-materially-l": { debate: GAS, pull: { market: -0.5 } },
  "the-gas-reservation-scheme-will-lower-east-coast-gas-prices": { debate: GAS, pull: { market: -0.5 } },
  "higher-east-coast-gas-prices-are-the-market-working-they-signal-scarcity-and-spe": { debate: GAS, pull: { market: 1, nature: -0.5 } },
  "mandatory-reservation-will-deter-investment-in-new-gas-supply-and-worsen-the-sho": { debate: GAS, pull: { market: 1, invest: 0.5 } },
  "western-australia-s-low-domestic-gas-prices-owe-more-to-abundant-cheap-offshore-": { debate: GAS, pull: { market: 0.5 } },
  "australia-should-tax-gas-exports-rather-than-reserve-gas-for-domestic-buyers": { debate: GAS, pull: { market: -0.5, invest: -0.5 } },
  "a-tax-on-gas-exports-would-lower-domestic-gas-prices": { debate: GAS, pull: { market: -0.5 } },

  "australia-should-repeal-its-federal-ban-on-nuclear-power-generation": { debate: NUCLEAR, pull: { market: 0.5 } },
  "the-ban-stops-the-market-from-finding-cheaper-and-faster-routes-to-nuclear-such-": { debate: NUCLEAR, pull: { market: 1 } },
  "repealing-the-ban-is-a-separate-decision-from-building-reactors-it-removes-a-pro": { debate: NUCLEAR, pull: { market: 0.5 } },

  "the-2025-overhaul-of-national-environment-law-will-deliver-faster-approvals-with": { debate: ENVIRONMENT, pull: { nature: 0.5 } },
  "the-new-environment-law-will-speed-up-project-approvals": { debate: ENVIRONMENT, pull: { nature: 0.5 } },
  "the-new-environment-law-will-weaken-protection-for-nature": { debate: ENVIRONMENT, pull: { nature: -0.5 } },
  "coal-gas-and-petroleum-projects-should-be-excluded-from-the-streamlined-approval": { debate: ENVIRONMENT, pull: { nature: -1 } },
  "keeping-gas-supply-projects-in-the-slowest-approval-lane-conflicts-with-the-gove": { debate: ENVIRONMENT, pull: { nature: 1 } },
  "the-streamlined-pathway-bioregional-plans-and-the-national-interest-exemption-co": { debate: ENVIRONMENT, pull: { nature: -0.5 } },
  "the-reforms-leave-the-minister-not-the-national-environmental-standards-as-the-f": { debate: ENVIRONMENT, pull: { nature: -0.5 } },

  "parliament-should-pass-the-2026-budget-s-restriction-of-negative-gearing-to-newl": { debate: GEARING, pull: { invest: -1 } },
  "negative-gearing-should-stay-limited-to-newly-built-homes": { debate: GEARING, pull: { invest: -1 } },
  "the-tax-system-should-not-treat-buying-a-second-home-more-favourably-than-buying": { debate: GEARING, pull: { invest: -1 } },
  "grandfathering-existing-investors-indefinitely-keeps-the-concession-alive-on-mos": { debate: GEARING, pull: { invest: -0.5 } },
  "limiting-negative-gearing-to-new-builds-would-make-housing-materially-more-affor": { debate: GEARING, pull: { invest: -0.5 } },
  "winding-back-negative-gearing-would-push-rents-up-as-investors-leave-the-market": { debate: GEARING, pull: { invest: 0.5 } },
  "foreign-buyers-are-the-main-reason-house-prices-are-out-of-reach": { debate: GEARING, pull: { border: 0.5 } },
  "foreign-buyers-push-up-the-price-of-new-homes": { debate: GEARING, pull: { border: 0.5 } },

  "net-overseas-migration-should-be-held-below-200-000-a-year": { debate: MIGRATION, pull: { border: 1 } },
  "australia-should-reduce-net-overseas-migration": { debate: MIGRATION, pull: { border: 1 } },
  "migrants-take-jobs-that-would-otherwise-go-to-australian-born-workers": { debate: MIGRATION, pull: { border: 1 } },
  "high-migration-weakens-the-pay-and-prospects-of-some-local-workers": { debate: MIGRATION, pull: { border: 1 } },
  "a-country-is-entitled-to-decide-how-many-people-it-admits-each-year": { debate: MIGRATION, pull: { border: 0.5 } },
};
