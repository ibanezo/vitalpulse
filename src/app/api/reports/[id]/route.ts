import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ok, fail, handleError } from "@/lib/api";
import { getReport } from "@/lib/queries";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** GET /api/reports/:id — full report with biomarkers + analysis. */
export async function GET(_req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const report = await getReport(id);
    if (!report) return fail(404, "Report not found.");
    return ok({ report });
  } catch (err) {
    return handleError(err);
  }
}

const UpdateReportSchema = z
  .object({
    title: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    testDate: z.coerce.date().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "No fields to update." });

/** PATCH /api/reports/:id — edit report metadata. */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const data = UpdateReportSchema.parse(await req.json());
    const report = await prisma.medicalReport.update({ where: { id }, data });
    return ok({ report });
  } catch (err) {
    return notFoundOr(err);
  }
}

/** DELETE /api/reports/:id — remove a report (cascades to biomarkers + analysis). */
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.medicalReport.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return notFoundOr(err);
  }
}

function notFoundOr(err: unknown) {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2025"
  ) {
    return fail(404, "Report not found.");
  }
  return handleError(err);
}
