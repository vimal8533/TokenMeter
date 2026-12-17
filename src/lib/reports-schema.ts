import { z } from "zod";
import { findModelPricing } from "@/data/pricing";
import {
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  parseNonNegativeNumber,
  parsePercentage,
} from "@/lib/calculator";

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

const NonNegativeNumericStringOrNumber = z
  .union([z.string().trim().max(32), z.number()])
  .transform((val) => String(val).trim())
  .refine(
    (val) => parseNonNegativeNumber(val) !== null,
    "Must be a valid non-negative number.",
  );

const PercentageStringOrNumber = z
  .union([z.string().trim().max(16), z.number()])
  .transform((val) => String(val).trim())
  .refine(
    (val) => parsePercentage(val) !== null,
    "Percentage must be between 0 and 100.",
  );

export const ReportWorkloadInputSchema = z
  .object({
    id: z.string().trim().min(1).max(32).optional(),
    name: z.string().trim().max(80).optional(),
    provider: z.enum(PROVIDERS),
    model: z.string().trim().min(1).max(120),
    monthlyRequests: NonNegativeNumericStringOrNumber,
    inputTokens: NonNegativeNumericStringOrNumber,
    outputTokens: NonNegativeNumericStringOrNumber,
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixPercentage: PercentageStringOrNumber,
    batchEligiblePercentage: PercentageStringOrNumber,
  })
  .superRefine((workload, ctx) => {
    const pricing = findModelPricing(workload.provider, workload.model);
    if (!pricing) {
      ctx.addIssue({
        code: "custom",
        path: ["model"],
        message: `Model "${workload.model}" is not a verified active model for ${workload.provider}.`,
      });
    }
  });

export const ReportLeadInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter your work or personal email address.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .transform((value) => value.toLowerCase()),
  company: z
    .string()
    .trim()
    .max(120, "Company name must be 120 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  role: z
    .string()
    .trim()
    .max(120, "Role must be 120 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  monthlySpendBand: z
    .union([z.enum(MONTHLY_SPEND_BANDS), z.literal("")])
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const SaveReportRequestSchema = z.object({
  lead: ReportLeadInputSchema,
  workloads: z
    .array(ReportWorkloadInputSchema)
    .min(1, "At least one workload is required to save a report.")
    .max(
      MAX_REPORT_WORKLOADS,
      `A maximum of ${MAX_REPORT_WORKLOADS} workloads per report is supported.`,
    ),
  simpleRoutingPercentage: z
    .number()
    .min(0, "Routing percentage must be between 0 and 100.")
    .max(100, "Routing percentage must be between 0 and 100.")
    .finite()
    .optional()
    .default(70),
  committedCapacityEnabled: z.boolean().optional().default(false),
});

export type SaveReportRequestPayload = z.infer<typeof SaveReportRequestSchema>;
