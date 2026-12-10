import { chatJson, toJsonSchema, estimateTokens, CONTEXT_TOKENS } from "./llm";
import { canonicalKey } from "./biomarker-names";
import type { ExtractedContent } from "./extract";
import {
  AnalysisResultSchema,
  ExtractionResultSchema,
  type AnalysisResult,
  type ExtractionResult,
} from "./types";

const EXTRACTION_SYSTEM = `You are a meticulous medical lab-report parser. You are given the raw text (or an image) of a medical test document. Extract every biomarker / measured value you can find.

Rules:
- Preserve exact biomarker names and units as printed in "name"; put the standard English name in "standardName" (the report may be in German, French, Macedonian or another language).
- Put numeric results in "value" and qualitative results (e.g. "Positive", "Reactive", "Negative") in "stringValue".
- Parse reference ranges: use refMin/refMax for numeric ranges; refText for non-numeric ones.
- Set "status" by comparing the value to its reference range: OPTIMAL/NORMAL when in range, LOW below range, HIGH above range, CRITICAL when dangerously out of range. If a value is qualitatively abnormal (e.g. a positive allergy), use HIGH or CRITICAL as appropriate.
- Choose the best-fit "category" for each biomarker.
- Do not invent values that are not present in the document.`;

const ANALYSIS_SYSTEM = `You are an empathetic, evidence-minded health educator (not a doctor). Given a set of lab biomarkers, produce a helpful, non-alarmist analysis and a practical action plan.

Rules:
- "summary": a clear, reassuring executive overview in plain language, highlighting the most important out-of-range markers.
- "systems": group findings into physiological domains (e.g. Cardiovascular Health, Immune System & Inflammation, Energy & Metabolism, Micronutrient Balance) with a status and short explanation.
- "supplements": recommend ONLY supplements justified by specific suboptimal/deficient markers; each needs a concrete dosage & timing, a rationale that cites the actual value, and a precaution note.
- "dos": specific, positive habits/diet/exercise tailored to these results.
- "donts": specific triggers, foods, or habits to avoid based on these results.
- Never claim to diagnose or treat. Keep advice general and safe, and defer to healthcare professionals for anything serious.`;

/** Parse an uploaded document's content into typed biomarkers via the local LLM. */
export async function parseReport(
  content: ExtractedContent,
  categoryHint?: string,
): Promise<ExtractionResult> {
  const hintLine = categoryHint
    ? `The user says this document is a "${categoryHint}".`
    : "";

  if (content.kind === "image") {
    return extractOnce(
      `${hintLine}\n\nExtract all biomarkers from the attached lab report image.`,
      [content.image],
    );
  }

  // Long reports are split so every call fits the model's context window;
  // otherwise Ollama silently drops part of the prompt and biomarkers go missing.
  const chunks = splitForContext(content.text);
  const results: ExtractionResult[] = [];
  for (const [i, chunk] of chunks.entries()) {
    const part =
      chunks.length > 1
        ? `This is part ${i + 1} of ${chunks.length} of the report. Extract only the biomarkers in this part.\n\n`
        : "";
    results.push(
      await extractOnce(
        `${hintLine}\n\n${part}Here is the lab report text:\n\n"""\n${chunk}\n"""`,
      ),
    );
  }
  return mergeExtractions(results);
}

function extractOnce(
  user: string,
  images?: Extract<ExtractedContent, { kind: "image" }>["image"][],
): Promise<ExtractionResult> {
  return chatJson({
    system: EXTRACTION_SYSTEM,
    user,
    images,
    schema: ExtractionResultSchema,
    temperature: 0.1,
  });
}

/**
 * Split report text into line-aligned chunks sized for the context window.
 * Budget: window − (system prompt + schema) − margin, shared ~1:4 between the
 * input text and the JSON answer (one table row becomes a much longer object).
 */
export function splitForContext(text: string): string[] {
  const overhead = estimateTokens(
    EXTRACTION_SYSTEM + JSON.stringify(toJsonSchema(ExtractionResultSchema)),
  );
  const available = CONTEXT_TOKENS - overhead - 300;
  const maxChars = Math.max(1200, Math.floor((available / 5) * 3.5));
  if (text.length <= maxChars) return [text];

  const lines = text.split(/\r?\n/);
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 0;
  for (const line of lines) {
    if (size + line.length + 1 > maxChars && current.length > 0) {
      chunks.push(current.join("\n"));
      // Carry two lines over so a table header or a wrapped row isn't orphaned.
      current = current.slice(-2);
      size = current.reduce((n, l) => n + l.length + 1, 0);
    }
    current.push(line);
    size += line.length + 1;
  }
  if (current.length > 0) chunks.push(current.join("\n"));
  return chunks;
}

/** Combine per-chunk results: first non-empty metadata wins, duplicate rows dropped. */
export function mergeExtractions(results: ExtractionResult[]): ExtractionResult {
  if (results.length === 1) return results[0];
  const seen = new Set<string>();
  const biomarkers = results.flatMap((r) => r.biomarkers).filter((b) => {
    const key = [
      canonicalKey(b.name, b.standardName),
      b.value ?? b.stringValue ?? "",
      (b.unit ?? "").toLowerCase(),
    ].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return {
    title: results.find((r) => r.title)?.title ?? "",
    category: results.find((r) => r.category)?.category ?? "Other",
    testDate: results.find((r) => r.testDate)?.testDate ?? null,
    biomarkers,
  };
}

export interface BiomarkerForAnalysis {
  name: string;
  value: number | null;
  stringValue: string | null;
  unit: string | null;
  refMin: number | null;
  refMax: number | null;
  refText: string | null;
  category: string;
  status: string;
}

/** Generate the health summary, supplement plan, and do's/don'ts for a report. */
export async function analyzeReport(input: {
  title: string;
  category: string;
  biomarkers: BiomarkerForAnalysis[];
}): Promise<AnalysisResult> {
  const table = input.biomarkers
    .map((b) => {
      const val = b.value ?? b.stringValue ?? "?";
      const ref =
        b.refText ??
        (b.refMin != null || b.refMax != null
          ? `${b.refMin ?? ""}-${b.refMax ?? ""}`
          : "n/a");
      return `- ${b.name}: ${val}${b.unit ? " " + b.unit : ""} (ref ${ref}) [${b.status}, ${b.category}]`;
    })
    .join("\n");

  const user = `Report: "${input.title}" (${input.category}).

Biomarkers:
${table}

Produce the analysis and action plan.`;

  return chatJson({
    system: ANALYSIS_SYSTEM,
    user,
    schema: AnalysisResultSchema,
    temperature: 0.4,
  });
}
