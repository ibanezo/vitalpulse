import { notFound } from "next/navigation";
import { getReport, getTrendableNames } from "@/lib/queries";
import { ReportDetail } from "@/components/report-detail";
import type { ClientReport } from "@/lib/client-types";
import { canonicalName } from "@/lib/biomarker-names";

export const dynamic = "force-dynamic";

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [report, trendableNames] = await Promise.all([
    getReport(id),
    getTrendableNames(),
  ]);

  if (!report) notFound();

  const clientReport: ClientReport = {
    id: report.id,
    title: report.title,
    category: report.category,
    testDate: report.testDate.toISOString(),
    createdAt: report.createdAt.toISOString(),
    rawText: report.rawText,
    biomarkers: report.biomarkers.map((b) => ({
      id: b.id,
      reportId: b.reportId,
      name: b.name,
      value: b.value,
      stringValue: b.stringValue,
      unit: b.unit,
      refMin: b.refMin,
      refMax: b.refMax,
      refText: b.refText,
      category: b.category,
      status: b.status,
      trendName: canonicalName(b.name, b.standardName),
    })),
    analysis: report.analysis
      ? {
          id: report.analysis.id,
          summary: report.analysis.summary,
          supplements: report.analysis.supplements,
          dos: report.analysis.dos,
          donts: report.analysis.donts,
          systems: report.analysis.systems,
          createdAt: report.analysis.createdAt.toISOString(),
        }
      : null,
  };

  return <ReportDetail report={clientReport} trendableNames={trendableNames} />;
}
