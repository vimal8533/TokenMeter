"use client";

import { useState } from "react";
import { CheckIcon, ShareIcon } from "@/components/ui/Icons";

interface ShareReportButtonProps {
  sharePath: string;
}

/**
 * Interactive share/copy-link button for public and sample reports.
 */
export function ShareReportButton({ sharePath }: ShareReportButtonProps) {
  const [copied, setCopied] = useState(false);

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
        return;
      } catch {
        // Fall through to clipboard copy if user dismissed native share or unsupported
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#0F172A] sm:text-sm"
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
  );
}
