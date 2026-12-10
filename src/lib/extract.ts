import { PDFParse } from "pdf-parse";
import type { ImageInput } from "./llm";

/**
 * Raw content extracted from an uploaded file, ready to hand to the LLM.
 * - `text`  : extracted plain text (PDF / CSV / TXT)
 * - `image` : the file is an image; feed it to a vision model instead
 */
export type ExtractedContent =
  | { kind: "text"; text: string }
  | { kind: "image"; image: ImageInput };

export const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "text/csv",
  "text/plain",
] as const;

export class UnsupportedFileError extends Error {}

/** Extract text (or an image payload) from an uploaded file's bytes. */
export async function extractContent(
  bytes: Uint8Array,
  mimeType: string,
  fileName: string,
): Promise<ExtractedContent> {
  const type = normalizeMime(mimeType, fileName);

  if (type === "application/pdf") {
    const text = await extractPdfText(bytes);
    return { kind: "text", text };
  }

  if (type === "text/csv" || type === "text/plain") {
    return { kind: "text", text: new TextDecoder().decode(bytes) };
  }

  if (type === "image/png" || type === "image/jpeg") {
    return {
      kind: "image",
      image: { base64: toBase64(bytes), mimeType: type },
    };
  }

  throw new UnsupportedFileError(
    `Unsupported file type "${mimeType}" (${fileName}). Accepted: PDF, PNG, JPG, CSV.`,
  );
}

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const parser = new PDFParse({ data: bytes });
  try {
    const result = await parser.getText();
    return result.text.trim();
  } finally {
    await parser.destroy();
  }
}

/** Browsers sometimes send generic/empty MIME types — fall back to extension. */
function normalizeMime(mimeType: string, fileName: string): string {
  const mt = (mimeType || "").toLowerCase();
  if (mt && mt !== "application/octet-stream") {
    return mt === "image/jpg" ? "image/jpeg" : mt;
  }
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  switch (ext) {
    case "pdf":
      return "application/pdf";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "csv":
      return "text/csv";
    case "txt":
      return "text/plain";
    default:
      return mt;
  }
}

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}
