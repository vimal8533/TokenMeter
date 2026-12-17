import { formatUsd } from "@/lib/calculator";

export interface ReportEmailTemplateInput {
  shareId: string;
  shareUrl: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
}

export interface RenderedReportEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatSavingsPct(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return "0.0%";
  }
  return `${value.toFixed(1)}%`;
}

/**
 * Renders a deterministic, responsive HTML and plain-text transactional email
 * strictly from server-calculated savings metrics and the verified share URL.
 */
export function renderSavingsReportEmail(
  input: ReportEmailTemplateInput,
): RenderedReportEmail {
  const currentMonthly = formatUsd(input.currentMonthlyCost);
  const optimizedMonthly = formatUsd(input.optimizedMonthlyCost);
  const monthlySavings = formatUsd(input.monthlySavings);
  const annualSavings = formatUsd(input.annualSavings);
  const savingsPct = formatSavingsPct(input.savingsPercentage);
  const safeShareUrl = escapeHtml(input.shareUrl);
  const safeShareId = escapeHtml(input.shareId);

  const subject = `Your TokenMeter Savings Report — Save ${monthlySavings}/mo (${savingsPct})`;

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
            <tr>
              <td style="background-color:#0f2942;padding:24px 28px;color:#ffffff;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="font-size:18px;font-weight:700;letter-spacing:-0.01em;color:#ffffff;">
                      TokenMeter
                    </td>
                    <td align="right" style="font-size:12px;color:#cbd5e1;">
                      LLM Cost Optimization Report
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#047857;">
                  Savings Summary
                </p>
                <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;font-weight:700;color:#0f172a;">
                  Estimated Savings: ${escapeHtml(monthlySavings)}/mo
                </h1>
                <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:#475569;">
                  Your TokenMeter workload estimate has been saved. Below is a summary of your baseline spend versus server-verified optimization savings.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:separate;border-spacing:0 10px;margin-bottom:20px;">
                  <tr>
                    <td width="48%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;vertical-align:top;">
                      <div style="font-size:12px;color:#64748b;">Current monthly cost</div>
                      <div style="margin-top:4px;font-size:18px;font-weight:700;color:#0f172a;">${escapeHtml(currentMonthly)}</div>
                    </td>
                    <td width="4%">&nbsp;</td>
                    <td width="48%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0f2942;border-radius:8px;padding:14px 16px;vertical-align:top;">
                      <div style="font-size:12px;color:#64748b;">Optimized monthly cost</div>
                      <div style="margin-top:4px;font-size:18px;font-weight:700;color:#0f2942;">${escapeHtml(optimizedMonthly)}</div>
                    </td>
                  </tr>
                  <tr>
                    <td width="48%" style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:14px 16px;vertical-align:top;">
                      <div style="font-size:12px;color:#065f46;">Monthly savings</div>
                      <div style="margin-top:4px;font-size:18px;font-weight:700;color:#047857;">${escapeHtml(monthlySavings)}</div>
                    </td>
                    <td width="4%">&nbsp;</td>
                    <td width="48%" style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:14px 16px;vertical-align:top;">
                      <div style="font-size:12px;color:#065f46;">Annual savings (${escapeHtml(savingsPct)})</div>
                      <div style="margin-top:4px;font-size:18px;font-weight:700;color:#047857;">${escapeHtml(annualSavings)}</div>
                    </td>
                  </tr>
                </table>

                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;">
                  <tr>
                    <td align="center" style="border-radius:6px;background-color:#0f2942;">
                      <a href="${safeShareUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">
                        View Full Report
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 8px 0;font-size:12px;line-height:1.5;color:#64748b;">
                  Or copy this link into your browser:
                  <br />
                  <a href="${safeShareUrl}" style="color:#0f2942;word-break:break-all;">${safeShareUrl}</a>
                </p>
                <p style="margin:16px 0 0 0;padding-top:16px;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.5;color:#64748b;">
                  Shared report link ID: ${safeShareId}. Public report pages omit all email, company, and role information.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    "TokenMeter — LLM Cost Optimization Report",
    "",
    `Current monthly cost: ${currentMonthly}`,
    `Optimized monthly cost: ${optimizedMonthly}`,
    `Monthly savings: ${monthlySavings}`,
    `Annual savings: ${annualSavings}`,
    `Savings percentage: ${savingsPct}`,
    "",
    `View Full Report: ${input.shareUrl}`,
    "",
    `Report ID: ${input.shareId}`,
    "Public report pages omit all personal contact details.",
  ].join("\n");

  return { subject, html, text };
}
