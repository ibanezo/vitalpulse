import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ok, fail, handleError } from "@/lib/api";
import { BIOMARKER_STATUSES, type BiomarkerStatus } from "@/lib/types";
import { computeStatus, rangeFromText } from "@/lib/biomarker-status";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const UpdateBiomarkerSchema = z
  .object({
    name: z.string().min(1).optional(),
    value: z.number().nullable().optional(),
    stringValue: z.string().nullable().optional(),
    unit: z.string().nullable().optional(),
    refMin: z.number().nullable().optional(),
    refMax: z.number().nullable().optional(),
    refText: z.string().nullable().optional(),
    category: z.string().min(1).optional(),
    status: z.enum(BIOMARKER_STATUSES).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "No fields to update." });

/** PATCH /api/biomarkers/:id — edit a single biomarker row. */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const data = UpdateBiomarkerSchema.parse(await req.json());

    // Recompute the status from the merged row so a value/range edit can't leave
    // a stale LOW/HIGH behind (and a hand-picked status can't contradict the range).
    const current = await prisma.biomarker.findUnique({
      where: { id },
      select: { value: true, stringValue: true, refMin: true, refMax: true, refText: true, status: true },
    });
    if (!current) return fail(404, "Biomarker not found.");
    const range = rangeFromText({
      refMin: data.refMin !== undefined ? data.refMin : current.refMin,
      refMax: data.refMax !== undefined ? data.refMax : current.refMax,
      refText: data.refText !== undefined ? data.refText : current.refText,
    });
    const status = computeStatus({
      value: data.value !== undefined ? data.value : current.value,
      refMin: range.refMin,
      refMax: range.refMax,
      stringValue: data.stringValue !== undefined ? data.stringValue : current.stringValue,
      refText: range.refText,
      proposed: data.status ?? (current.status as BiomarkerStatus),
    });

    const biomarker = await prisma.biomarker.update({
      where: { id },
      data: { ...data, refMin: range.refMin, refMax: range.refMax, status },
    });
    return ok({ biomarker });
  } catch (err) {
    return notFoundOr(err);
  }
}

/** DELETE /api/biomarkers/:id — remove a biomarker row. */
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.biomarker.delete({ where: { id } });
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
    return fail(404, "Biomarker not found.");
  }
  return handleError(err);
}
