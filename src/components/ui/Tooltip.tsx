"use client";

import { useId, useState } from "react";
import { InfoIcon } from "@/components/ui/Icons";

interface TooltipProps {
  label: string;
  content: string;
}

/**
 * Accessible hover/focus/tap tooltip for explaining technical calculator fields.
 */
export function Tooltip({ label, content }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? tooltipId : undefined}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F172A]"
      >
        <InfoIcon className="h-3.5 w-3.5" />
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-full left-0 z-50 mb-2 w-56 max-w-[calc(100vw-2rem)] rounded-lg border border-[#E2E8F0] bg-[#0F172A] px-3 py-2 text-[11px] leading-4 font-normal text-white shadow-lg sm:left-1/2 sm:w-60 sm:-translate-x-1/2"
        >
          {content}
        </span>
      )}
    </span>
  );
}
