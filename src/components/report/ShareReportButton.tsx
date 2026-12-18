"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, ShareIcon } from "@/components/ui/Icons";

interface ShareReportButtonProps {
  sharePath: string;
  reportId?: string;
}

/**
 * Interactive share/copy-link button for public and sample reports.
 */
export function ShareReportButton({ sharePath, reportId }: ShareReportButtonProps) {
  const [copied, setCopied] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copyError, setCopyError] = useState(false);

  async function copyText(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement("textarea");
        input.value = text;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const didCopy = document.execCommand("copy");
        document.body.removeChild(input);
        if (!didCopy) return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  async function handleCopyReportId() {
    if (!reportId) return;
    const didCopy = await copyText(reportId);
    setCopiedId(didCopy);
    setCopyError(!didCopy);
    if (didCopy) window.setTimeout(() => setCopiedId(false), 3000);
  }

  async function handleShare() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${sharePath}`
        : sharePath;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "TokenMeter LLM Cost Optimization Report",
          url,
        });
        setCopyError(false);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const didCopy = await copyText(url);
    setCopied(didCopy);
    setCopyError(!didCopy);
    if (didCopy) window.setTimeout(() => setCopied(false), 3000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleShare}
        aria-live="polite"
        aria-label={copyError ? "Share link could not be copied" : copied ? "Share link copied" : "Share report"}
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#0F172A] sm:text-sm"
      >
        {copied ? (
          <>
            <CheckIcon className="h-3.5 w-3.5 text-[#047857]" />
            <span className="text-[#047857]">Link Copied</span>
          </>
        ) : (
          <>
            <ShareIcon className="h-3.5 w-3.5" />
            <span>Share</span>
          </>
        )}
      </button>
      {reportId && (
        <button
          type="button"
          onClick={handleCopyReportId}
          aria-label={copiedId ? "Report ID copied" : "Copy report ID"}
          className="ml-1 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
        >
          {copiedId ? <CheckIcon className="h-3.5 w-3.5 text-[#047857]" /> : <CopyIcon className="h-3.5 w-3.5" />}
          {copiedId ? "ID copied" : "Copy ID"}
        </button>
      )}
      {copyError && <span className="sr-only" role="status">Copy failed. Select and copy the value manually.</span>}
    </div>
  );
}
