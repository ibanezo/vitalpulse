import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { analyzeReport } from "@/lib/ai";
import { ok, fail, handleError, serializeAnalysis, deserializeAnalysis } from "@/lib/api";

export const runtime = "nodejs";
export const maxDuration = 120;

const BodySchema = z.object({ reportId: z.string().min(1) });

/**
 * POST /api/analyze  { reportId }
 *
 * Runs the LLM health analysis for a report's biomarkers and upserts the
 * resulting Analysis (summary, supplements, do's, don'ts, system breakdown).
 */
export async function POST(req: Request) {
  try {
    const json = await req.json().catch(() => null);
    const { reportId } = BodySchema.parse(json);

    const report = await prisma.medicalReport.findUnique({
      where: { id: reportId },
      include: { biomarkers: true },
    });
    if (!report) return fail(404, "Report not found.");
    if (report.biomarkers.length === 0) {
      return fail(422, "This report has no biomarkers to analyze.");
    }

    const result = await analyzeReport({
      title: report.title,
      category: report.category,
      biomarkers: report.biomarkers,
    });

    const data = serializeAnalysis(result);
    const analysis = await prisma.analysis.upsert({
      where: { reportId },
      create: { reportId, ...data },
      update: data,
    });

    return ok({ analysis: deserializeAnalysis(analysis) });
  } catch (err) {
    return handleError(err);
  }
}
