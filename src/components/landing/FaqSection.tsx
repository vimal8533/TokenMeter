import { FAQ_ITEMS } from "@/data/landing";
import { ChevronDownIcon } from "@/components/ui/Icons";

/**
 * Five-question FAQ accordion reflecting TokenMeter's actual estimation, privacy, and architecture.
 */
export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="cv-auto border-b border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-[#047857] uppercase">
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base leading-7 text-[#64748B]">
            Transparent answers on pricing methodology, quality tiers, privacy,
            and multi-workload analysis.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.id}
              className="group rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 transition-colors open:bg-white open:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:text-base [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDownIcon className="h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-3 border-t border-[#E2E8F0] pt-3 text-sm leading-6 text-[#64748B]">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
