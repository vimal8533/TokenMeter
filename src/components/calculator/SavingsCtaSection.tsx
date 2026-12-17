"use client";

import Link from "next/link";
import { useState } from "react";
import { formatUsd, type WorkloadInput } from "@/lib/calculator";
import type { CombinedCommittedCapacitySummary } from "@/lib/committed-capacity";
import type { EmailDeliveryResult } from "@/lib/email-service";
import { MONTHLY_SPEND_BANDS } from "@/lib/reports-schema";
import {
  resolveSavingsCta,
  type SavingsCtaDescriptor,
} from "@/lib/savings-cta";

interface SavingsCtaSectionProps {
  optimization: CombinedCommittedCapacitySummary | null;
  workloads: WorkloadInput[];
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
}

type SaveStatus = "idle" | "loading" | "success" | "error";

interface SavedReportInfo {
  shareId: string;
  monthlySavings: number;
  optimizedMonthlyCost: number;
  emailDelivery?: EmailDeliveryResult;
}

function isValidEmailFormat(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function SaveReportForm({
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
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [emailError, setEmailError] = useState("");
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [serverError, setServerError] = useState("");
  const [savedReport, setSavedReport] = useState<SavedReportInfo | null>(null);
  const [copiedShareId, setCopiedShareId] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: {
            email: trimmedEmail,
            company: company.trim(),
            role: role.trim(),
            monthlySpendBand,
          },
          workloads: workloads.map((item) => ({
            id: item.id,
            provider: item.provider,
            model: item.model,
            monthlyRequests: item.monthlyRequests,
            inputTokens: item.inputTokens,
            outputTokens: item.outputTokens,
            taskType: item.taskType,
            qualityRequirement: item.qualityRequirement,
            repeatedPrefixPercentage: item.repeatedPrefixPercentage,
            batchEligiblePercentage: item.batchEligiblePercentage,
          })),
          simpleRoutingPercentage,
          committedCapacityEnabled,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        shareId?: string;
        summary?: {
          monthlySavings?: number;
          optimizedMonthlyCost?: number;
        };
        emailDelivery?: EmailDeliveryResult;
        error?: string;
      } | null;

      if (!response.ok || !payload?.shareId) {
        setStatus("error");
        setServerError(
          payload?.error ??
            "Unable to save your report right now. Please try again.",
        );
        return;
      }

      setStatus("success");
      setSavedReport({
        shareId: payload.shareId,
        monthlySavings: payload.summary?.monthlySavings ?? 0,
        optimizedMonthlyCost: payload.summary?.optimizedMonthlyCost ?? 0,
        emailDelivery: payload.emailDelivery,
      });
    } catch {
      setStatus("error");
      setServerError(
        "Network error while saving your report. Please check your connection and try again.",
      );
    }
  }

  async function handleCopyReportLink() {
    if (!savedReport?.shareId) {
      return;
    }
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/report/${savedReport.shareId}`
        : `/report/${savedReport.shareId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareId(true);
    } catch {
      setCopiedShareId(false);
    }
  }

  if (status === "success" && savedReport) {
    const reportHref = `/report/${savedReport.shareId}`;
    const delivery = savedReport.emailDelivery;
    const isEmailWarning =
      delivery?.status === "failed" || delivery?.status === "skipped";

    const titleText =
      delivery?.status === "accepted"
        ? "Savings report saved · Email request queued"
        : delivery?.status === "duplicate_suppressed"
          ? "Savings report saved · Duplicate email skipped"
          : isEmailWarning
            ? "Savings report saved · Email not sent"
            : "Savings report saved";

    return (
      <div
        role="status"
        className="mt-4 rounded-md border border-emerald-200 bg-emerald-50/70 p-4 text-xs"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-emerald-900">{titleText}</p>
            <p className="mt-1 text-emerald-800 tabular-nums">
              Server-verified savings: {formatUsd(savedReport.monthlySavings)} /
              mo (optimized spend {formatUsd(savedReport.optimizedMonthlyCost)} /
              mo).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReportLink}
              className="cursor-pointer rounded border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-50 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            >
              {copiedShareId ? "Link Copied" : "Copy Report Link"}
            </button>
            <Link
              href={reportHref}
              className="inline-flex items-center rounded bg-[#0f2942] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-1 focus:outline-none"
            >
              View Report
            </Link>
          </div>
        </div>

        {isEmailWarning ? (
          <p
            role="alert"
            className="mt-2.5 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-4 text-amber-900"
          >
            {delivery?.message ??
              "Your report was saved and is accessible via the link above, but the email could not be sent."}
          </p>
        ) : (
          <p className="mt-2.5 text-[11px] leading-4 text-emerald-800">
            {delivery?.message ??
              "Share this anonymized report URL with your team (personal contact fields are omitted)."}
          </p>
        )}
      </div>
    );
  }

  const isLoading = status === "loading";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 rounded-md border border-slate-200 bg-slate-50/70 p-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="report-lead-email"
            className="block text-xs font-medium text-slate-700"
          >
            Email <span className="text-red-600">*</span>
          </label>
          <input
            id="report-lead-email"
            type="email"
            required
            disabled={isLoading}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) {
                setEmailError("");
              }
            }}
            placeholder="you@company.com"
            aria-invalid={Boolean(emailError)}
            className={
              emailError
                ? "mt-1.5 block w-full rounded-md border border-red-400 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
                : "mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none"
            }
          />
          {emailError && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {emailError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="report-lead-company"
            className="block text-xs font-medium text-slate-700"
          >
            Company <span className="text-slate-400">(optional)</span>
          </label>
          <input
            id="report-lead-company"
            type="text"
            maxLength={120}
            disabled={isLoading}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme Labs"
            className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="report-lead-role"
            className="block text-xs font-medium text-slate-700"
          >
            Role <span className="text-slate-400">(optional)</span>
          </label>
          <input
            id="report-lead-role"
            type="text"
            maxLength={120}
            disabled={isLoading}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Engineering Lead, CTO"
            className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="report-lead-spend-band"
            className="block text-xs font-medium text-slate-700"
          >
            Monthly spend band <span className="text-slate-400">(optional)</span>
          </label>
          <select
            id="report-lead-spend-band"
            disabled={isLoading}
            value={monthlySpendBand}
            onChange={(e) => setMonthlySpendBand(e.target.value)}
            className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none"
          >
            <option value="">Select spend band...</option>
            {MONTHLY_SPEND_BANDS.map((band) => (
              <option key={band} value={band}>
                {band}
              </option>
            ))}
          </select>
        </div>
      </div>

      {status === "error" && serverError && (
        <div
          role="alert"
          className="mt-3 rounded-md border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-xs text-red-800"
        >
          {serverError}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500">
          Savings are recalculated server-side before saving and requesting
          email delivery.
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:ring-2 focus:ring-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="cursor-pointer rounded-md bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Saving & emailing..." : "Save Report"}
          </button>
        </div>
      </div>
    </form>
  );
}

function SavingsCtaCardContent({
  descriptor,
  workloads,
  simpleRoutingPercentage,
  committedCapacityEnabled,
}: {
  descriptor: SavingsCtaDescriptor;
  workloads: WorkloadInput[];
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      aria-labelledby="savings-cta-heading"
      className={
        descriptor.isProminent
          ? "mt-6 rounded-lg border border-[#0f2942]/30 border-l-4 border-l-[#0f2942] bg-white p-6 shadow-2xs"
          : "mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-2xs"
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p
            className={
              descriptor.isProminent
                ? "text-xs font-semibold tracking-wider text-emerald-700 uppercase"
                : "text-xs font-semibold tracking-wider text-slate-500 uppercase"
            }
          >
            {descriptor.eyebrow}
          </p>
          <h2
            id="savings-cta-heading"
            className="mt-1 text-base font-semibold text-slate-900"
          >
            {descriptor.headline}
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-slate-600">
            {descriptor.description}
          </p>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className={
              descriptor.isProminent
                ? "w-full cursor-pointer rounded-md bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none sm:w-auto"
                : "w-full cursor-pointer rounded-md border border-[#0f2942] bg-white px-4 py-2 text-sm font-medium text-[#0f2942] hover:bg-slate-50 focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none sm:w-auto"
            }
          >
            {descriptor.ctaLabel}
          </button>
        </div>
      </div>

      {isOpen &&
        (descriptor.variant === "save-report" ? (
          <SaveReportForm
            workloads={workloads}
            simpleRoutingPercentage={simpleRoutingPercentage}
            committedCapacityEnabled={committedCapacityEnabled}
            onCancel={() => setIsOpen(false)}
          />
        ) : (
          <div
            role="status"
            className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-700"
          >
            <span className="font-semibold text-slate-900">
              Backend integration pending:
            </span>{" "}
            {descriptor.pendingIntegrationNotice}
          </div>
        ))}
    </section>
  );
}

/**
 * Displays a deterministic next-step CTA below the TokenMeter results based
 * on the final optimized monthly savings across all active strategies.
 */
export function SavingsCtaSection({
  optimization,
  workloads,
  simpleRoutingPercentage,
  committedCapacityEnabled,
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
    />
  );
}
