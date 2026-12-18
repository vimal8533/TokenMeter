import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
}

/**
 * TokenMeter geometric navy meter mark with emerald savings indicator + wordmark.
 */
export function BrandLogo({ href = "/", size = "md" }: BrandLogoProps) {
  const iconDimensions = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const textClass =
    size === "sm"
    ? "text-sm font-semibold tracking-[-0.025em] text-[#102238]"
      : "text-base font-semibold tracking-[-0.025em] text-[#102238]";

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`flex ${iconDimensions} shrink-0 items-center justify-center rounded-[10px] bg-[#102238] shadow-[0_3px_8px_rgba(16,34,56,0.16)] ring-1 ring-inset ring-white/10`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4.5 w-4.5"
          aria-hidden="true"
        >
          {/* Outer precision meter arc */}
          <path
            d="M4.5 16.5a8.5 8.5 0 1 1 15 0"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Optimized emerald efficiency arc */}
          <path
            d="M12 6.5a8.5 8.5 0 0 1 7.5 10"
            stroke="#059669"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
          {/* Needle pointing toward optimized green quadrant */}
          <path
            d="M12 16l4.2-4.8"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Emerald pivot indicator */}
          <circle cx="12" cy="16.5" r="2" fill="#059669" />
        </svg>
      </span>
      <span className={textClass}>TokenMeter</span>
    </>
  );

  if (!href) {
    return <span className="inline-flex items-center gap-2.5">{content}</span>;
  }

  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
    >
      {content}
    </Link>
  );
}
