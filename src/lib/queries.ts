import { prisma } from "./prisma";
import { deserializeAnalysis } from "./api";
import { isFlagged } from "./biomarker-ui";
import { canonicalKey, canonicalName } from "./biomarker-names";
import { conversionFactor, dominantUnit } from "./biomarker-units";

export interface ReportSummary {
  id: string;
  title: string;
  category: string;
  testDate: Date;
  createdAt: Date;
  biomarkerCount: number;
  flaggedCount: number;
  hasAnalysis: boolean;
}

/** All reports, newest test first, with lightweight summary stats. */
export async function listReports(): Promise<ReportSummary[]> {
  const reports = await prisma.medicalReport.findMany({
    orderBy: { testDate: "desc" },
    include: {
      _count: { select: { biomarkers: true } },
      analysis: { select: { id: true } },
      biomarkers: { select: { status: true } },
    },
  });

  return reports.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    testDate: r.testDate,
    createdAt: r.createdAt,
    biomarkerCount: r._count.biomarkers,
    flaggedCount: r.biomarkers.filter((b) => isFlagged(b.status)).length,
    hasAnalysis: Boolean(r.analysis),
  }));
}

/** Full report with ordered biomarkers and a deserialized analysis (if any). */
export async function getReport(id: string) {
  const report = await prisma.medicalReport.findUnique({
    where: { id },
    include: {
      biomarkers: { orderBy: [{ category: "asc" }, { name: "asc" }] },
      analysis: true,
    },
  });
  if (!report) return null;
  return {
    ...report,
    analysis: report.analysis ? deserializeAnalysis(report.analysis) : null,
  };
}

export type FullReport = NonNullable<Awaited<ReturnType<typeof getReport>>>;
export type ReportBiomarker = FullReport["biomarkers"][number];

export interface HistoryPoint {
  reportId: string;
  reportTitle: string;
  testDate: Date;
  value: number | null;
  unit: string | null;
  refMin: number | null;
  refMax: number | null;
  status: string;
}

/**
 * Time series for a biomarker across all reports (for the trend viewer).
 * Matches every spelling of the marker — other labs, languages, word order —
 * via its canonical key, so "S-Ferritin" and "Ferritin (Serum)" share one line.
 */
export async function getBiomarkerHistory(name: string): Promise<HistoryPoint[]> {
  const key = canonicalKey(name);
  // A personal tracker holds hundreds of rows, not millions: matching in JS keeps
  // the alias logic in one place instead of duplicating it in SQL.
  const rows = await prisma.biomarker.findMany({
    include: { report: { select: { id: true, title: true, testDate: true } } },
  });

  const points = rows
    .filter((b) => canonicalKey(b.name, b.standardName) === key)
    .sort((a, z) => a.report.testDate.getTime() - z.report.testDate.getTime());

  // Labs use different units (mg/dL vs mmol/L, g/dL vs g/L): plot everything in
  // the unit most points use. Points with an unknown conversion are left out
  // rather than drawn on the wrong scale. Stored values are never changed.
  const unit = dominantUnit(points.map((b) => b.unit));
  const marker = canonicalName(name);
  const scale = (v: number | null, f: number) =>
    v == null ? null : f === 1 ? v : Math.round(v * f * 100) / 100;

  return points.flatMap((b) => {
    const f = conversionFactor(marker, b.unit, unit);
    if (f == null) return [];
    return [{
      reportId: b.report.id,
      reportTitle: b.report.title,
      testDate: b.report.testDate,
      value: scale(b.value, f),
      unit: unit ?? b.unit,
      refMin: scale(b.refMin, f),
      refMax: scale(b.refMax, f),
      status: b.status,
    }];
  });
}

/** Canonical names of numeric biomarkers measured in more than one report (worth trending). */
export async function getTrendableNames(): Promise<string[]> {
  const rows = await prisma.biomarker.findMany({
    where: { value: { not: null } },
    select: { name: true, standardName: true, reportId: true },
  });

  const reportsByKey = new Map<string, { name: string; reports: Set<string> }>();
  for (const b of rows) {
    const key = canonicalKey(b.name, b.standardName);
    const entry = reportsByKey.get(key) ?? { name: canonicalName(b.name, b.standardName), reports: new Set() };
    entry.reports.add(b.reportId);
    reportsByKey.set(key, entry);
  }

  return [...reportsByKey.values()]
    .filter((e) => e.reports.size > 1)
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));
}
