// What the business sells. Residential, recurring and move-out work is always shown; commercial work only while
// commercial bidding is switched on (Settings, owner). Widening or narrowing the list is the switch's job, not an edit here.
export const RESIDENTIAL_SERVICE_TYPES = ["residential", "recurring", "move_out"] as const;
export const ALL_SERVICE_TYPES = ["residential", "recurring", "move_out", "commercial"] as const;
export type ServiceTypeValue = (typeof ALL_SERVICE_TYPES)[number];
export const shownServiceTypes = (commercialEnabled: boolean): readonly ServiceTypeValue[] => (commercialEnabled ? ALL_SERVICE_TYPES : RESIDENTIAL_SERVICE_TYPES);

/**
 * Default wording under the price on a printed bid. A starting point to review, not legal advice: change
 * it here (one place) once you have your own terms. Payment terms follow the project's milestone split.
 */
export const BID_TERMS: readonly string[] = [
  "Price covers the scope listed above, performed during agreed access times.",
  "A deposit is due to schedule the work, with the balance due on completion.",
  "Extra areas or repeat visits outside this scope are quoted separately.",
  "A certificate of insurance is available on request.",
];

/**
 * What the commercial switch (Settings, owner only) shows. Shown on the switch itself so nobody has to guess;
 * keep it in step with the places that read the flag (navigation, the bid and project pages, the pricing
 * rules page, the lead drawer, the Growth page and the commercial goal form).
 */
export const COMMERCIAL_FEATURES: readonly string[] = [
  "Bids: the bid builder, saved versions and the printable bid",
  "Projects: milestone invoices, work days, costs and project profit",
  "Pricing rules for bids",
  "Build bid and Open bid in the lead drawer",
  "Growth: Bids and projects (sales metrics) and What it takes (the commercial goal math)",
  "Growth settings: the commercial goal assumptions",
];
