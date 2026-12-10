import { prisma } from "@/lib/prisma";
import { extractContent } from "@/lib/extract";
import { parseReport } from "@/lib/ai";
import { ok, fail, handleError } from "@/lib/api";
import { computeStatus, rangeFromText } from "@/lib/biomarker-status";

export const runtime = "nodejs";
export const maxDuration = 120; // local LLM parsing can be slow

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

/**
 * POST /api/upload
 * multipart/form-data: file (required), category?, testDate? (YYYY-MM-DD)
 *
 * Extracts text/image from the file, parses biomarkers with the local LLM,
 * and persists a MedicalReport + its Biomarkers.
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData().catch(() => null);
    if (!form) return fail(400, "Expected multipart/form-data.");

    const file = form.get("file");
    if (!(file instanceof File)) return fail(400, "Missing 'file' upload.");
    if (file.size === 0) return fail(400, "Uploaded file is empty.");
    if (file.size > MAX_BYTES) return fail(413, "File exceeds the 15 MB limit.");

    const categoryHint = (form.get("category") as string | null)?.trim() || undefined;
    const testDateRaw = (form.get("testDate") as string | null)?.trim() || undefined;

    const bytes = new Uint8Array(await file.arrayBuffer());
    const content = await extractContent(bytes, file.type, file.name);

    if (content.kind === "text" && content.text.trim().length < 10) {
      return fail(
        422,
        "Could not read meaningful text from this file. If it's a scanned image, upload it as PNG/JPG for image analysis.",
      );
    }

    const extracted = await parseReport(content, categoryHint);

    if (extracted.biomarkers.length === 0) {
      return fail(422, "No biomarkers could be extracted from this document.");
    }

    const testDate =
      parseDate(testDateRaw) ?? parseDate(extracted.testDate) ?? new Date();
    const rawText = content.kind === "text" ? content.text : null;

    const report = await prisma.medicalReport.create({
      data: {
        title: extracted.title || file.name,
        category: categoryHint || extracted.category || "Other",
        testDate,
        rawText,
        biomarkers: {
          create: extracted.biomarkers.map(rangeFromText).map((b) => ({
            name: b.name,
            standardName: b.standardName,
            value: b.value,
            stringValue: b.stringValue,
            unit: b.unit,
            refMin: b.refMin,
            refMax: b.refMax,
            refText: b.refText,
            category: b.category,
            // The model's status is only a proposal: range arithmetic decides.
            status: computeStatus({
              value: b.value,
              refMin: b.refMin,
              refMax: b.refMax,
              stringValue: b.stringValue,
              refText: b.refText,
              proposed: b.status,
            }),
          })),
        },
      },
      include: { biomarkers: true },
    });

    return ok({ report }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
