import { z } from "zod";
import {
  MAX_CONVERSION_BODY_BYTES,
  MAX_REPORT_WORKLOADS,
  PREFERRED_CONSULTATION_WINDOWS,
  type PreferredConsultationWindow,
} from "@/lib/constants";
import { ReportWorkloadInputSchema } from "@/lib/reports-schema";

export {
  MAX_CONVERSION_BODY_BYTES,
  PREFERRED_CONSULTATION_WINDOWS,
  type PreferredConsultationWindow,
};

export const ConsultationRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter your email address.")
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
  preferredWindow: z
    .union([z.enum(PREFERRED_CONSULTATION_WINDOWS), z.literal("")])
    .optional()
    .transform((value) => (value && value.length > 0 ? value : "Flexible")),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  workloads: z
    .array(ReportWorkloadInputSchema)
    .min(1, "At least one workload is required.")
    .max(
      MAX_REPORT_WORKLOADS,
      `A maximum of ${MAX_REPORT_WORKLOADS} workloads is supported.`,
    ),
  simpleRoutingPercentage: z
    .number()
    .min(0)
    .max(100)
    .finite()
    .optional()
    .default(70),
  committedCapacityEnabled: z.boolean().optional().default(false),
});

export type ConsultationRequestPayload = z.infer<
  typeof ConsultationRequestSchema
>;

export const PriceAlertRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter your email address.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .transform((value) => value.toLowerCase()),
  company: z
    .string()
    .trim()
    .max(120, "Company name must be 120 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  workloads: z
    .array(ReportWorkloadInputSchema)
    .min(1, "At least one workload is required.")
    .max(
      MAX_REPORT_WORKLOADS,
      `A maximum of ${MAX_REPORT_WORKLOADS} workloads is supported.`,
    ),
  simpleRoutingPercentage: z
    .number()
    .min(0)
    .max(100)
    .finite()
    .optional()
    .default(70),
  committedCapacityEnabled: z.boolean().optional().default(false),
});

export type PriceAlertRequestPayload = z.infer<typeof PriceAlertRequestSchema>;
