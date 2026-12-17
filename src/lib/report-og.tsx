import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/calculator";
import { getPublicReportByShareId } from "@/lib/public-reports";

export const REPORT_OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

export async function renderReportSocialImage(
  shareId: string,
): Promise<ImageResponse> {
  const report = await getPublicReportByShareId(shareId);

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0f2942",
            color: "#ffffff",
            padding: "64px",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>
            TokenMeter
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", fontSize: 52, fontWeight: 700 }}>
              LLM Cost Optimization Report
            </div>
            <div style={{ display: "flex", fontSize: 24, color: "#cbd5e1" }}>
              Estimate AI API spend across providers with verified pricing.
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#94a3b8" }}>
            tokenmeter.ai
          </div>
        </div>
      ),
      { ...REPORT_OG_IMAGE_SIZE },
    );
  }

  const { summary, workloads } = report;
  const workloadText =
    workloads.length === 1 ? "1 Workload" : `${workloads.length} Workloads`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f8fafc",
          color: "#0f172a",
          padding: "52px 60px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#0f2942",
                color: "#ffffff",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              T
            </div>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>
              TokenMeter
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: "8px",
              backgroundColor: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#047857",
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            {`Shared Savings Report · ${workloadText}`}
          </div>
        </div>

        {/* Hero savings metric card */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "#0f2942",
            color: "#ffffff",
            borderRadius: "16px",
            padding: "40px 44px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", fontSize: 22, color: "#94a3b8" }}>
              Estimated Monthly Savings
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 64,
                fontWeight: 700,
                color: "#34d399",
              }}
            >
              {`${formatUsd(summary.monthlySavings)} / mo`}
            </div>
            <div style={{ display: "flex", fontSize: 24, color: "#e2e8f0" }}>
              {`${formatUsd(summary.annualSavings)} / yr · ${summary.savingsPercentage.toFixed(1)}% cost reduction`}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              alignItems: "flex-end",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ display: "flex", fontSize: 18, color: "#94a3b8" }}>
                Original Spend
              </div>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 600 }}>
                {`${formatUsd(summary.currentMonthlyCost)} / mo`}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ display: "flex", fontSize: 18, color: "#94a3b8" }}>
                Optimized Spend
              </div>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: "#6ee7b7" }}>
                {`${formatUsd(summary.optimizedMonthlyCost)} / mo`}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 20,
            color: "#475569",
          }}
        >
          <div style={{ display: "flex" }}>
            Deterministic optimization · Model Switching, Caching, Batch, Routing &amp; Commitment
          </div>
          <div style={{ display: "flex", color: "#0f2942", fontWeight: 600 }}>
            Verified Pricing
          </div>
        </div>
      </div>
    ),
    { ...REPORT_OG_IMAGE_SIZE },
  );
}
