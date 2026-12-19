"use client";

import { useState } from "react";
import {
  ArrowRightIcon,
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ExternalLinkIcon,
} from "@/components/ui/Icons";
import { formatUsd, type WorkloadInput } from "@/lib/calculator";
import { InlineSpinner } from "@/components/ui/LoadingStates";
import type { CombinedCommittedCapacitySummary } from "@/lib/committed-capacity";
import { PREFERRED_CONSULTATION_WINDOWS } from "@/lib/constants";
import type { EmailDeliveryStatus } from "@/lib/email-service";
import {
  resolveSavingsCta,
  type SavingsCtaDescriptor,
} from "@/lib/savings-cta";

interface SavingsCtaSectionProps {
  optimization: CombinedCommittedCapacitySummary | null;
  workloads: WorkloadInput[];
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
  onNavigateSave: () => void;
}

type SubmissionStatus = "idle" | "loading" | "success" | "error";

function isValidEmailFormat(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function serializeWorkloadsForApi(workloads: WorkloadInput[]) {
  return workloads.map((item) => ({
    id: item.id,
    ...(item.name && item.name.trim() !== ""
      ? { name: item.name.trim().slice(0, 80) }
      : {}),
    provider: item.provider,
    model: item.model,
    monthlyRequests: item.monthlyRequests,
    inputTokens: item.inputTokens,
    outputTokens: item.outputTokens,
    taskType: item.taskType,
    qualityRequirement: item.qualityRequirement,
    repeatedPrefixPercentage: item.repeatedPrefixPercentage,
    batchEligiblePercentage: item.batchEligiblePercentage,
  }));
}

function ConsultationRequestForm({
  workloads,
  simpleRoutingPercentage,
  committedCapacityEnabled,
  onCancel,
}: {
  workloads: WorkloadInput[];
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
  onCancel: () => void;
}) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [preferredWindow, setPreferredWindow] = useState<string>("Flexible");
  const [notes, setNotes] = useState("");
  const [emailError, setEmailError] = useState("");
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [serverError, setServerError] = useState("");
  const [savedOutcome, setSavedOutcome] = useState<{
    requestId: string;
    estimatedMonthlySavings: number;
    calendarUrl?: string;
    emailDelivery: { status: EmailDeliveryStatus; message: string };
  } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") {
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Please enter your email address.");
      return;
    }
    if (!isValidEmailFormat(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    setEmailError("");
    setServerError("");
    setStatus("loading");

    try {
      const response = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          company: company.trim(),
          role: role.trim(),
          preferredWindow,
          notes: notes.trim(),
          workloads: serializeWorkloadsForApi(workloads),
          simpleRoutingPercentage,
          committedCapacityEnabled,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        requestId?: string;
        estimatedMonthlySavings?: number;
        calendarUrl?: string;
        emailDelivery?: { status: EmailDeliveryStatus; message: string };
        error?: string;
      } | null;

      if (!response.ok || !payload?.requestId) {
        setStatus("error");
        setServerError(
          payload?.error ??
            "Unable to save your consultation request right now.",
        );
        return;
      }

      setStatus("success");
      setSavedOutcome({
        requestId: payload.requestId,
        estimatedMonthlySavings: payload.estimatedMonthlySavings ?? 0,
        calendarUrl: payload.calendarUrl,
        emailDelivery: payload.emailDelivery ?? {
          status: "skipped",
          message: "Consultation request saved.",
        },
      });
    } catch {
      setStatus("error");
      setServerError(
        "Network error while sending your request. Please check your connection.",
      );
    }
  }

  if (status === "success" && savedOutcome) {
    return (
      <div
        role="status"
        className="mt-4 rounded-2xl border border-emerald-200 bg-[#F0FDF4] p-5 text-xs shadow-[0_6px_20px_rgba(4,120,87,0.06)]"
      >
        <div className="flex items-start gap-2.5">
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
          <div className="space-y-1.5">
            <p className="font-semibold text-[#0F172A]">
              Meterline consultation request saved
            </p>
            <p className="text-[#475569]">
              This request does not book a meeting. Use the scheduling link below to choose a time if it is available.
            </p>
            <p className="text-[#0F172A]/80 tabular-nums">
              Recorded server-verified opportunity of{" "}
              {formatUsd(savedOutcome.estimatedMonthlySavings)} / mo (Request ID:{" "}
              <span className="font-mono-code">{savedOutcome.requestId}</span>).
            </p>
            <p className="text-[#64748B]">{savedOutcome.emailDelivery.message}</p>
            {savedOutcome.calendarUrl && (
              <a
                href={savedOutcome.calendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                <span>Open Meterline Scheduling Calendar</span>
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isLoading = status === "loading";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.035)] sm:p-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="consult-email"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Email <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="consult-email"
            type="email"
            required
            disabled={isLoading}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError("");
            }}
            placeholder="you@company.com"
            aria-invalid={Boolean(emailError)}
            className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          />
          {emailError && (
            <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
              {emailError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="consult-company"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Company <span className="text-[#64748B]">(optional)</span>
          </label>
          <input
            id="consult-company"
            type="text"
            maxLength={120}
            disabled={isLoading}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme Corp"
            className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="consult-role"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Role <span className="text-[#64748B]">(optional)</span>
          </label>
          <input
            id="consult-role"
            type="text"
            maxLength={120}
            disabled={isLoading}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="VP Engineering, CTO"
            className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="consult-window"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Preferred timing
          </label>
          <select
            id="consult-window"
            disabled={isLoading}
            value={preferredWindow}
            onChange={(e) => setPreferredWindow(e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          >
            {PREFERRED_CONSULTATION_WINDOWS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="consult-notes"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Architecture notes <span className="text-[#64748B]">(optional)</span>
          </label>
          <textarea
            id="consult-notes"
            rows={2}
            maxLength={500}
            disabled={isLoading}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Latency constraints, evaluation criteria, or committed spend questions..."
            className="mt-1.5 block w-full resize-y rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          />
        </div>
      </div>

      {status === "error" && serverError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]"
        >
          {serverError}
        </div>
      )}

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          disabled={isLoading}
          onClick={onCancel}
          className="w-full cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-center text-xs font-medium text-[#0F172A] hover:bg-slate-50 sm:w-auto"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          aria-label={isLoading ? "Submitting consultation request" : undefined}
          className="relative w-full cursor-pointer rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60 sm:w-auto"
        >
          <span className={isLoading ? "opacity-0" : ""}>Request Consultation</span>
          {isLoading && <InlineSpinner className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
        </button>
      </div>
    </form>
  );
}

function PriceAlertSignupForm({
  workloads,
  simpleRoutingPercentage,
  committedCapacityEnabled,
  onCancel,
}: {
  workloads: WorkloadInput[];
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
  onCancel: () => void;
}) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [emailError, setEmailError] = useState("");
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [serverError, setServerError] = useState("");
  const [savedOutcome, setSavedOutcome] = useState<{
    requestId: string;
    emailDelivery: { status: EmailDeliveryStatus; message: string };
  } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") {
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Please enter your email address.");
      return;
    }
    if (!isValidEmailFormat(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    setEmailError("");
    setServerError("");
    setStatus("loading");

    try {
      const response = await fetch("/api/price-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          company: company.trim(),
          workloads: serializeWorkloadsForApi(workloads),
          simpleRoutingPercentage,
          committedCapacityEnabled,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        requestId?: string;
        emailDelivery?: { status: EmailDeliveryStatus; message: string };
        error?: string;
      } | null;

      if (!response.ok || !payload?.requestId) {
        setStatus("error");
        setServerError(
          payload?.error ??
            "Unable to register your price-drop notification right now.",
        );
        return;
      }

      setStatus("success");
      setSavedOutcome({
        requestId: payload.requestId,
        emailDelivery: payload.emailDelivery ?? {
          status: "skipped",
          message: "Price alert saved.",
        },
      });
    } catch {
      setStatus("error");
      setServerError("Network error while saving your notification preference.");
    }
  }

  if (status === "success" && savedOutcome) {
    return (
      <div
        role="status"
        className="mt-4 rounded-lg border border-emerald-200 bg-[#ECFDF5] p-4 text-xs"
      >
        <div className="flex items-start gap-2.5">
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
          <div className="space-y-1">
            <p className="font-semibold text-[#0F172A]">
              Price-drop notification signup saved
            </p>
            <p className="text-[#0F172A]/80">
              Signup ID:{" "}
              <span className="font-mono-code">{savedOutcome.requestId}</span>
            </p>
            <p className="text-[#64748B]">{savedOutcome.emailDelivery.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const isLoading = status === "loading";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="alert-email"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Email <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="alert-email"
            type="email"
            required
            disabled={isLoading}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError("");
            }}
            placeholder="you@company.com"
            aria-invalid={Boolean(emailError)}
            className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          />
          {emailError && (
            <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
              {emailError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="alert-company"
            className="block text-xs font-medium text-[#0F172A]"
          >
            Company <span className="text-[#64748B]">(optional)</span>
          </label>
          <input
            id="alert-company"
            type="text"
            maxLength={120}
            disabled={isLoading}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme Corp"
            className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
          />
        </div>
      </div>

      {status === "error" && serverError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]"
        >
          {serverError}
        </div>
      )}

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          disabled={isLoading}
          onClick={onCancel}
          className="w-full cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-center text-xs font-medium text-[#0F172A] hover:bg-slate-50 sm:w-auto"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          aria-label={isLoading ? "Submitting price-drop alert" : undefined}
          className="relative w-full cursor-pointer rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60 sm:w-auto"
        >
          <span className={isLoading ? "opacity-0" : ""}>Notify Me When Prices Drop</span>
          {isLoading && <InlineSpinner className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
        </button>
      </div>
    </form>
  );
}

function SavingsCtaCardContent({
  descriptor,
  workloads,
  simpleRoutingPercentage,
  committedCapacityEnabled,
  onNavigateSave,
}: {
  descriptor: SavingsCtaDescriptor;
  workloads: WorkloadInput[];
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
  onNavigateSave: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const Icon =
    descriptor.variant === "book-call"
      ? CalendarIcon
      : descriptor.variant === "notify-price-drop"
        ? BellIcon
        : ArrowRightIcon;

  return (
    <section
      aria-labelledby="savings-cta-heading"
      className={
        descriptor.isProminent
          ? "rounded-2xl border border-emerald-200 bg-[#F0FDF4] p-5 shadow-[0_12px_32px_rgba(4,120,87,0.08)] sm:p-6"
          : "rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p
            className={
              descriptor.isProminent
                ? "text-xs font-semibold tracking-wider text-[#047857] uppercase"
                : "text-xs font-semibold tracking-wider text-[#64748B] uppercase"
            }
          >
            {descriptor.eyebrow}
          </p>
          <h2
            id="savings-cta-heading"
          className="mt-1 text-lg font-semibold tracking-tight text-[#0F172A] sm:text-xl"
          >
            {descriptor.headline}
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-[#64748B]">
            {descriptor.description}
          </p>
        </div>

        {descriptor.variant === "book-call" && (
          <dl className="grid min-w-0 grid-cols-2 gap-3 rounded-xl border border-emerald-200/80 bg-white/80 px-4 py-3 sm:mx-auto sm:min-w-72">
            <div>
              <dt className="text-[11px] font-medium text-[#475569]">Estimated monthly</dt>
              <dd className="mt-0.5 break-words text-base font-semibold text-[#047857] tabular-nums sm:text-lg">{descriptor.formattedMonthlySavings}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#475569]">Annual projection</dt>
              <dd className="mt-0.5 break-words text-base font-semibold text-[#047857] tabular-nums sm:text-lg">{descriptor.formattedAnnualSavings}</dd>
            </div>
          </dl>
        )}

        <div className="flex w-full shrink-0 flex-col-reverse items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
          {descriptor.variant !== "save-report" && (
            <button
              type="button"
              onClick={onNavigateSave}
              className="w-full cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-center text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#0F172A] sm:w-auto"
            >
              Save Report
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (descriptor.variant === "save-report") {
                onNavigateSave();
              } else {
                setIsOpen((prev) => !prev);
              }
            }}
            aria-expanded={
              descriptor.variant === "save-report" ? undefined : isOpen
            }
            className={
              descriptor.isProminent
                ? "inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:w-auto"
                : "inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:w-auto"
            }
          >
            <Icon className="h-4 w-4" />
            <span>{descriptor.ctaLabel}</span>
          </button>
        </div>
      </div>

      {isOpen && descriptor.variant === "book-call" && (
        <ConsultationRequestForm
          workloads={workloads}
          simpleRoutingPercentage={simpleRoutingPercentage}
          committedCapacityEnabled={committedCapacityEnabled}
          onCancel={() => setIsOpen(false)}
        />
      )}

      {isOpen && descriptor.variant === "notify-price-drop" && (
        <PriceAlertSignupForm
          workloads={workloads}
          simpleRoutingPercentage={simpleRoutingPercentage}
          committedCapacityEnabled={committedCapacityEnabled}
          onCancel={() => setIsOpen(false)}
        />
      )}
    </section>
  );
}

/**
 * Threshold-driven conversion panel displayed below Optimization Results:
 * - >$1,000/mo: Prominent Meterline consultation request backed by Supabase
 * - <$50/mo or $0/mo: Honest assessment + price-drop alert signup backed by Supabase
 * - $50-$1,000/mo: Direct CTA to Save & Share Report screen
 */
export function SavingsCtaSection({
  optimization,
  workloads,
  simpleRoutingPercentage,
  committedCapacityEnabled,
  onNavigateSave,
}: SavingsCtaSectionProps) {
  if (!optimization || optimization.pricedCount === 0) {
    return null;
  }

  const descriptor = resolveSavingsCta({
    finalMonthlySavings: optimization.totalMonthlySavings,
    finalAnnualSavings: optimization.totalAnnualSavings,
    baselineMonthlyCost: optimization.baselineMonthlyCost,
    optimizedMonthlyCost: optimization.finalOptimizedMonthlyCost,
  });

  const calculationKey = `${descriptor.variant}:${optimization.baselineMonthlyCost}:${optimization.finalOptimizedMonthlyCost}:${workloads.length}:${simpleRoutingPercentage}:${committedCapacityEnabled}`;

  return (
    <SavingsCtaCardContent
      key={calculationKey}
      descriptor={descriptor}
      workloads={workloads}
      simpleRoutingPercentage={simpleRoutingPercentage}
      committedCapacityEnabled={committedCapacityEnabled}
      onNavigateSave={onNavigateSave}
    />
  );
}
