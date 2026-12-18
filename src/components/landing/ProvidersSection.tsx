import { SUPPORTED_PROVIDERS } from "@/data/landing";

/**
 * Clean 6-provider comparison grid referencing TokenMeter's verified catalog without implying partnerships.
 */
export function ProvidersSection() {
  return (
    <section
      id="providers"
      aria-labelledby="providers-heading"
      className="cv-auto border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#047857] uppercase">
            Supported Providers
          </p>
          <h2
            id="providers-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            Six providers evaluated in one deterministic engine
          </h2>
          <p className="mt-3 text-base leading-7 text-[#64748B]">
            Compare standard, cached input, and async batch rates across active
            flagship, mid-range, and small models.
          </p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_PROVIDERS.map((provider) => (
            <li
              key={provider.id}
              className="flex items-start gap-4 rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_4px_16px_rgba(15,35,58,0.035)] transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_26px_rgba(15,35,58,0.07)]"
            >
              <span
                aria-hidden="true"
                className="font-mono-code flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE5EE] bg-[#F5F8FC] text-xs font-semibold text-[#102238]"
              >
                {provider.shortCode}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  {provider.name}
                </h3>
                <p className="mt-1 text-sm leading-6 text-[#64748B]">
                  {provider.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
