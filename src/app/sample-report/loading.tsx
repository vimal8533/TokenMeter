import { PublicReportSkeleton } from "@/components/ui/LoadingStates";
import { SiteFooter } from "@/components/ui/SiteFooter";

export default function SampleReportLoading() {
  return <PublicReportSkeleton footer={<SiteFooter />} />;
}
