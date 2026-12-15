import Link from "next/link";
import { NAV_LINKS } from "@/data/landing";

/**
 * Site footer with TokenMeter summary, navigation links, and privacy note.
 */
export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="text-base font-semibold tracking-tight text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-zinc-50"
            >
              TokenMeter
            </Link>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Transparent LLM cost estimation across leading AI providers. No
              login required.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-zinc-600 transition-colors hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/calculator"
              className="text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              Calculator
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-zinc-200/80 pt-6 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-500">
          TokenMeter provides illustrative cost modeling and transparent
          estimates. Always verify current rates with your AI provider before
          making production changes.
        </div>
      </div>
    </footer>
  );
}
