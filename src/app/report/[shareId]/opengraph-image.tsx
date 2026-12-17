import { connection } from "next/server";
import { REPORT_OG_IMAGE_SIZE, renderReportSocialImage } from "@/lib/report-og";

export const alt = "TokenMeter Shared Savings Report";
export const size = REPORT_OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  await connection();
  const { shareId } = await params;
  return renderReportSocialImage(shareId);
}
