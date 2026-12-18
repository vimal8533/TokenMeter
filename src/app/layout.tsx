import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Inter, Source_Code_Pro } from "next/font/google";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import "./globals.css";

const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
const vercelHost = process.env.VERCEL_URL?.trim();
const metadataOrigin =
  configuredAppUrl || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  display: "optional",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(metadataOrigin),
  title: "TokenMeter — LLM Cost Optimizer",
  description:
    "Analyze your LLM API spending, discover cost-efficient models, and uncover practical savings without compromising your workload requirements.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sourceCodePro.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
