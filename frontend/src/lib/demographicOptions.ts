export const GENDER_OPTIONS = ["Woman", "Man", "Non-binary", "Prefer to self-describe", "Prefer not to say"];

export const AGE_RANGE_OPTIONS = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];

export const EDUCATION_LEVEL_OPTIONS = [
  "High school or equivalent",
  "Certificate/diploma",
  "Bachelor's degree",
  "Postgraduate degree",
  "Prefer not to say",
];

export const RELATIONSHIP_STATUS_OPTIONS = [
  "Single",
  "In a relationship",
  "Married / de facto",
  "Separated / divorced",
  "Widowed",
  "Prefer not to say",
];

/** Asked by pollsters as well as the four above, so they are offered on the account page and not at sign-up. */
export const EMPLOYMENT_OPTIONS = [
  "Working full-time",
  "Working part-time or casually",
  "Looking for work",
  "Studying",
  "Retired",
  "Caring or home duties",
  "Not working for another reason",
];

// The edges fall on the census's weekly bands of $800, $1,500, $2,500 and $3,500, so answers can be compared with it.
export const HOUSEHOLD_INCOME_OPTIONS = ["Under $41,600", "$41,600 to $77,999", "$78,000 to $129,999", "$130,000 to $181,999", "$182,000 or more"];

export const HOUSING_OPTIONS = ["Own outright", "Own with a mortgage", "Rent", "Live with family or friends", "Something else"];

export const CHILDREN_OPTIONS = ["Yes", "No"];

export const BIRTHPLACE_OPTIONS = ["Australia", "Another country"];

export const LANGUAGE_OPTIONS = ["English only", "Another language"];

export const FEDERAL_VOTE_OPTIONS = [
  "Labor",
  "Liberal, National or LNP",
  "Greens",
  "One Nation",
  "An independent",
  "Another party",
  "Didn’t vote, or not eligible",
  "Can’t remember",
];

export const LEFT_RIGHT_OPTIONS = ["0 (left)", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10 (right)"];

export const RELIGION_OPTIONS = [
  "No religion",
  "Catholic",
  "Anglican",
  "Another Christian faith",
  "Islam",
  "Buddhism",
  "Hinduism",
  "Sikhism",
  "Judaism",
  "Another religion",
];

export const INDIGENOUS_OPTIONS = ["No", "Yes, Aboriginal", "Yes, Torres Strait Islander", "Yes, both"];

export const UNION_OPTIONS = ["Yes", "No"];

export const OAUTH_PROVIDER_LABELS: Record<string, string> = {
  google: "Google",
  microsoft: "Microsoft",
  apple: "Apple",
  facebook: "Facebook",
  twitter: "X (Twitter)",
  discord: "Discord",
  reddit: "Reddit",
};
