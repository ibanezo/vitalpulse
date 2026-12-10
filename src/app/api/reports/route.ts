import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, handleError } from "@/lib/api";
import { listReports } from "@/lib/queries";
import { BIOMARKER_STATUSES } from "@/lib/types";

export const runtime = "nodejs";

/** GET /api/reports — list all reports (newest test first) with summary counts. */
export async function GET() {
  try {
    return ok({ reports: await listReports() });
  } catch (err) {
    return handleError(err);
  }
}

const BiomarkerInput = z.object({
  name: z.string().min(1),
  value: z.number().nullable().optional(),
  stringValue: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  refMin: z.number().nullable().optional(),
  refMax: z.number().nullable().optional(),
  refText: z.string().nullable().optional(),
  category: z.string().min(1),
  status: z.enum(BIOMARKER_STATUSES),
});

const CreateReportSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  testDate: z.coerce.date(),
  rawText: z.string().nullable().optional(),
  biomarkers: z.array(BiomarkerInput).optional(),
});

/** POST /api/reports — manually create a report (optionally with biomarkers). */
export async function POST(req: Request) {
  try {
    const body = CreateReportSchema.parse(await req.json());
    const report = await prisma.medicalReport.create({
      data: {
        title: body.title,
        category: body.category,
        testDate: body.testDate,
        rawText: body.rawText ?? null,
        biomarkers: body.biomarkers
          ? { create: body.biomarkers.map(normalizeBiomarker) }
          : undefined,
      },
      include: { biomarkers: true },
    });
    return ok({ report }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export function normalizeBiomarker(b: z.infer<typeof BiomarkerInput>) {
  return {
    name: b.name,
    value: b.value ?? null,
    stringValue: b.stringValue ?? null,
    unit: b.unit ?? null,
    refMin: b.refMin ?? null,
    refMax: b.refMax ?? null,
    refText: b.refText ?? null,
    category: b.category,
    status: b.status,
  };
}
