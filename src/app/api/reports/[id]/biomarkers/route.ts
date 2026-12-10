import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, handleError } from "@/lib/api";
import { BIOMARKER_STATUSES } from "@/lib/types";
import { computeStatus, rangeFromText } from "@/lib/biomarker-status";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const CreateBiomarkerSchema = z.object({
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

/** POST /api/reports/:id/biomarkers — add a biomarker row to a report. */
export async function POST(req: Request, { params }: Params) {
  try {
    const { id: reportId } = await params;
    const input = rangeFromText(CreateBiomarkerSchema.parse(await req.json()));

    const report = await prisma.medicalReport.findUnique({
      where: { id: reportId },
      select: { id: true },
    });
    if (!report) return fail(404, "Report not found.");

    const biomarker = await prisma.biomarker.create({
      data: {
        reportId,
        name: input.name,
        value: input.value ?? null,
        stringValue: input.stringValue ?? null,
        unit: input.unit ?? null,
        refMin: input.refMin ?? null,
        refMax: input.refMax ?? null,
        refText: input.refText ?? null,
        category: input.category,
        // Range arithmetic decides LOW/HIGH/NORMAL; the chosen status only refines it.
        status: computeStatus({
          value: input.value,
          refMin: input.refMin,
          refMax: input.refMax,
          stringValue: input.stringValue,
          refText: input.refText,
          proposed: input.status,
        }),
      },
    });
    return ok({ biomarker }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
