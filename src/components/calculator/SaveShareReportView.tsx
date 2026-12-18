"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  MailIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { InlineSpinner } from "@/components/ui/LoadingStates";
import { formatUsd, type WorkloadInput } from "@/lib/calculator";
import type { CombinedCommittedCapacitySummary } from "@/lib/committed-capacity";
import { MONTHLY_SPEND_BANDS } from "@/lib/constants";
import type { EmailDeliveryResult } from "@/lib/email-service";
import { formatSavingsPercentage } from "@/lib/recommendations";

interface SaveShareReportViewProps {
  workloads: WorkloadInput[];
  optimization: CombinedCommittedCapacitySummary;
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
  onBackToResults: () => void;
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

/**
 * Screen 4 — Two-column Save & Share Report experience connecting to POST /api/reports
 * (Supabase atomic persistence + Resend transactional email).
 */
export function SaveShareReportView({
  workloads,
  optimization,
  simpleRoutingPercentage,
  committedCapacityEnabled,
  onBackToResults,
}: SaveShareReportViewProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [emailError, setEmailError] = useState("");
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [serverError, setServerError] = useState("");
  const [savedReport, setSavedReport] = useState<SavedReportInfo | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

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
          response.status === 409
            ? "A recent duplicate submission was prevented. If you already saved this report, use the original share link."
            : payload?.error ??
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
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement("textarea");
        input.value = shareUrl;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const didCopy = document.execCommand("copy");
        document.body.removeChild(input);
        if (!didCopy) throw new Error("Clipboard copy unavailable");
      }
      setCopiedShareLink(true);
      window.setTimeout(() => setCopiedShareLink(false), 3000);
    } catch {
      setCopiedShareLink(false);
    }
  }

  const shareUrlDisplay =
    savedReport && typeof window !== "undefined"
      ? `${window.location.origin}/report/${savedReport.shareId}`
      : savedReport
        ? `/report/${savedReport.shareId}`
        : "";

  const isLoading = status === "loading";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.035em] text-[#102238] sm:text-3xl">
            Save &amp; Share Report
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Persist a server-verified snapshot, email a summary, and generate an
            anonymized link for your team.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToResults}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#0F172A]"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>Back to Results</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Save Form or Success Panel */}
        <div className="lg:col-span-7">
          {status === "success" && savedReport ? (
            <section
              role="status"
              aria-labelledby="save-success-heading"
              className="rounded-2xl border border-emerald-200/80 bg-white p-6 shadow-[0_12px_32px_rgba(8,122,88,0.07)]"
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]"
                >
                  <CheckIcon className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="save-success-heading"
                    className="text-base font-semibold text-[#0F172A]"
                  >
                    Report successfully saved
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#64748B] tabular-nums">
                    Server-verified savings:{" "}
                    <span className="font-semibold text-[#047857]">
                      {formatUsd(savedReport.monthlySavings)} / mo
                    </span>{" "}
                    &middot; {formatUsd(savedReport.monthlySavings * 12)} / yr
                    projected &middot; Optimized cost{" "}
                    {formatUsd(savedReport.optimizedMonthlyCost)} / mo.
                  </p>
                </div>
              </div>

              {/* Distinct Email Delivery Status Card */}
              <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
                  <MailIcon className="h-4 w-4 text-[#64748B]" />
                  <span>
                    {savedReport.emailDelivery?.status === "accepted"
                      ? "Email accepted for sending (queued)"
                      : savedReport.emailDelivery?.status ===
                          "duplicate_suppressed"
                        ? "Email already queued (duplicate prevented)"
                        : savedReport.emailDelivery?.status === "failed"
                          ? "Email sending failed (report still saved)"
                          : "Email delivery skipped (report saved)"}
                  </span>
                </div>
                <p className="mt-1.5 leading-5 text-[#64748B]">
                  {savedReport.emailDelivery?.message ??
                    "Use the unique public report URL below to view and share this report."}
                </p>
              </div>

              {/* Shareable URL Box */}
              <div className="mt-5 space-y-2.5">
                <label
                  htmlFor="shareable-report-url"
                  className="block text-xs font-medium text-[#0F172A]"
                >
                  Public Shareable Report URL
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="shareable-report-url"
                    type="text"
                    readOnly
                    value={shareUrlDisplay}
                    onClick={(e) => e.currentTarget.select()}
                    className="font-mono-code block w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyReportLink}
                    aria-live="polite"
                    aria-label={copiedShareLink ? "Report link copied" : "Copy report link"}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                  >
                    <CopyIcon className="h-3.5 w-3.5" />
                    <span>
                      {copiedShareLink ? "Copied!" : "Copy Report Link"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setStatus("idle");
                    setSavedReport(null);
                  }}
                  className="cursor-pointer text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                >
                  Send to another recipient
                </button>

                <Link
                  href={`/report/${savedReport.shareId}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  <span>View Report</span>
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_8px_28px_rgba(15,35,58,0.05)] sm:p-6"
            >
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Report Details &amp; Email Delivery
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Enter an email address to save this estimate and request a copy
                of your shareable report link.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="report-lead-email"
                    className="block text-xs font-medium text-[#0F172A]"
                  >
                    Email Address <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="report-lead-email"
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
                    className={
                      emailError
                        ? "mt-1.5 block w-full rounded-lg border border-[#DC2626] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#DC2626] focus:ring-2 focus:ring-red-600/15 focus:outline-none"
                        : "mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
                    }
                  />
                  {emailError && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-[#DC2626]"
                    >
                      {emailError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="report-lead-company"
                    className="block text-xs font-medium text-[#0F172A]"
                  >
                    Company <span className="text-[#64748B]">(optional)</span>
                  </label>
                  <input
                    id="report-lead-company"
                    type="text"
                    maxLength={120}
                    disabled={isLoading}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Corp"
                    className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-lead-role"
                    className="block text-xs font-medium text-[#0F172A]"
                  >
                    Role <span className="text-[#64748B]">(optional)</span>
                  </label>
                  <input
                    id="report-lead-role"
                    type="text"
                    maxLength={120}
                    disabled={isLoading}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Engineering Lead, CTO"
                    className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="report-lead-spend-band"
                    className="block text-xs font-medium text-[#0F172A]"
                  >
                    Current Monthly AI Spend{" "}
                    <span className="text-[#64748B]">(optional)</span>
                  </label>
                  <select
                    id="report-lead-spend-band"
                    disabled={isLoading}
                    value={monthlySpendBand}
                    onChange={(e) => setMonthlySpendBand(e.target.value)}
                    className="mt-1.5 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none"
                  >
                    <option value="">Select monthly spend band...</option>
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
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]"
                >
                  {serverError}
                </div>
              )}

              <div className="mt-5 flex flex-col gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                  <span>
                    Costs are recalculated server-side; duplicate emails within
                    15 minutes are automatically suppressed.
                  </span>
                </p>

                <button
                  type="submit"
                  disabled={isLoading}
                  aria-busy={isLoading}
                  aria-label={isLoading ? "Saving report" : undefined}
                  className="relative shrink-0 cursor-pointer rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className={isLoading ? "opacity-0" : ""}>Save Report</span>
                  {isLoading && <InlineSpinner className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Column: Report Snapshot */}
        <aside
          aria-labelledby="report-snapshot-heading"
          className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_8px_28px_rgba(15,35,58,0.05)] sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
            <h2
              id="report-snapshot-heading"
              className="text-sm font-semibold text-[#0F172A]"
            >
              Report Snapshot
            </h2>
            <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#0F172A] tabular-nums">
              {workloads.length}{" "}
              {workloads.length === 1 ? "Workload" : "Workloads"}
            </span>
          </div>

          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[#64748B]">Current Monthly Cost</dt>
              <dd className="font-semibold text-[#0F172A] tabular-nums">
                {formatUsd(optimization.baselineMonthlyCost)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#64748B]">Optimized Monthly Cost</dt>
              <dd className="font-semibold text-[#0F172A] tabular-nums">
                {formatUsd(optimization.finalOptimizedMonthlyCost)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3">
              <dt className="font-medium text-[#0F172A]">Monthly Savings</dt>
              <dd className="font-semibold text-[#047857] tabular-nums">
                {formatUsd(optimization.totalMonthlySavings)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="font-medium text-[#0F172A]">Annual Savings</dt>
              <dd className="font-semibold text-[#047857] tabular-nums">
                {formatUsd(optimization.totalAnnualSavings)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="font-medium text-[#0F172A]">Cost Reduction</dt>
              <dd className="rounded-md bg-[#ECFDF5] px-2 py-0.5 font-semibold text-[#047857] tabular-nums">
                {formatSavingsPercentage(optimization.totalSavingsPercentage)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs leading-5 text-[#64748B]">
            <p className="font-semibold text-[#0F172A]">
              Public report privacy guarantee
            </p>
            <p className="mt-1">
              Your email address, company name, role, and spend band are stored
              privately in Supabase and are strictly excluded from the public
              shareable report URL.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
