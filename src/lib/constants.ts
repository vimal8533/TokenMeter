export const MAX_DESCRIPTION_LENGTH = 3000;
export const MAX_EXTRACTED_WORKLOADS = 6;

export const MAX_REPORT_BODY_BYTES = 65_536;
export const MAX_REPORT_WORKLOADS = 20;

export const MONTHLY_SPEND_BANDS = [
  "Under $1,000/mo",
  "$1,000 - $10,000/mo",
  "$10,000 - $50,000/mo",
  "$50,000+/mo",
  "Unsure",
] as const;

export type MonthlySpendBand = (typeof MONTHLY_SPEND_BANDS)[number];

export const MAX_CONVERSION_BODY_BYTES = 65_536;

export const PREFERRED_CONSULTATION_WINDOWS = [
  "This week",
  "Next week",
  "Flexible",
] as const;

export type PreferredConsultationWindow =
  (typeof PREFERRED_CONSULTATION_WINDOWS)[number];

export const DEFAULT_SIMPLE_ROUTING_PERCENTAGE = 70;
