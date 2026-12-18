import { HOW_IT_WORKS_STEPS } from "@/data/landing";
import { BarChartIcon, LayersIcon, ShareIcon } from "@/components/ui/Icons";

const STEP_ICONS = [LayersIcon, BarChartIcon, ShareIcon] as const;

/**
 * Three-step explanation of how TokenMeter analyzes workloads and calculates deterministic savings.
 */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="cv-auto border-b border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#047857] uppercase">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            From plain-English workloads to verified cost savings
          </h2>
          <p className="mt-3 text-base leading-7 text-[#64748B]">
            Model your API usage without billing exports or SDK changes—every
            estimate traces back to official per-token rate cards.
          </p>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const StepIcon = STEP_ICONS[index] ?? LayersIcon;
            return (
              <li
                key={step.stepNumber}
                className="rounded-2xl border border-[#DCE5EE] bg-white p-6 shadow-[0_6px_22px_rgba(15,35,58,0.04)] transition-shadow hover:shadow-[0_10px_30px_rgba(15,35,58,0.07)]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-100 bg-[#EAF7F1] text-[#087A58]">
                  <StepIcon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#0F172A]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#64748B]">
                  {step.description}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
