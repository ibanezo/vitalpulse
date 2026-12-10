import { z } from "zod";

/**
 * Shared domain types + Zod schemas for VitalPulse.
 *
 * The extraction / analysis schemas double as the "structured output" contract
 * we hand to the local LLM (converted to JSON Schema via `z.toJSONSchema`).
 */

export const BIOMARKER_STATUSES = [
  "OPTIMAL",
  "NORMAL",
  "LOW",
  "HIGH",
  "CRITICAL",
] as const;
export type BiomarkerStatus = (typeof BIOMARKER_STATUSES)[number];

/** Report document types offered in the upload UI. */
export const REPORT_CATEGORIES = [
  "General Blood Panel",
  "Allergy Test",
  "Hormone Panel",
  "Microbiome / Gut Health",
  "Other",
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

/** Physiological grouping for individual biomarkers. */
export const BIOMARKER_CATEGORIES = [
  "Vitamins & Minerals",
  "Lipids",
  "Metabolic",
  "Allergies",
  "Thyroid",
  "Hormones",
  "Inflammation",
  "Blood Count",
  "Liver",
  "Kidney",
  "Gut Health",
  "Other",
] as const;

// ---------------------------------------------------------------------------
// Extraction (Module A) — messy report text -> typed biomarkers
// ---------------------------------------------------------------------------

export const ExtractedBiomarkerSchema = z.object({
  name: z.string().describe('Biomarker name exactly as printed, e.g. "Vitamin D (25-OH)", "Ferritin".'),
  standardName: z
    .string()
    .nullable()
    .describe(
      'The standard English name of this biomarker, even if the report is in another language or uses an abbreviation, e.g. "Vitamin D (25-OH)", "Hemoglobin", "ALT", "LDL Cholesterol". null if unsure.',
    ),
  value: z
    .number()
    .nullable()
    .describe("Numeric result, or null for qualitative results."),
  stringValue: z
    .string()
    .nullable()
    .describe('Qualitative result such as "Positive" / "Reactive", else null.'),
  unit: z.string().nullable().describe('Unit, e.g. "ng/mL", "mg/dL". null if none.'),
  refMin: z.number().nullable().describe("Lower bound of the reference range, else null."),
  refMax: z.number().nullable().describe("Upper bound of the reference range, else null."),
  refText: z
    .string()
    .nullable()
    .describe("Non-numeric reference range text (e.g. 'Negative'), else null."),
  category: z
    .enum(BIOMARKER_CATEGORIES)
    .describe("Best-fit physiological category for this biomarker."),
  status: z
    .enum(BIOMARKER_STATUSES)
    .describe(
      "Where the value falls: OPTIMAL/NORMAL in range, LOW/HIGH out of range, CRITICAL if dangerously off.",
    ),
});
export type ExtractedBiomarker = z.infer<typeof ExtractedBiomarkerSchema>;

export const ExtractionResultSchema = z.object({
  title: z.string().describe("Short human title for this report."),
  category: z.string().describe("Report type, e.g. 'General Blood Panel'."),
  testDate: z
    .string()
    .nullable()
    .describe("Test date as YYYY-MM-DD if found in the document, else null."),
  biomarkers: z.array(ExtractedBiomarkerSchema),
});
export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;

// ---------------------------------------------------------------------------
// Analysis (Modules C & D) — biomarkers -> insights + action plan
// ---------------------------------------------------------------------------

export const SupplementSchema = z.object({
  name: z.string().describe('e.g. "Vitamin D3 + K2", "Magnesium Glycinate".'),
  dosage: z.string().describe('Suggested dosage & timing, e.g. "5000 IU daily with a fat-containing meal".'),
  rationale: z.string().describe("Why this is suggested, referencing the specific biomarker(s)."),
  precaution: z.string().describe("Precautions / contraindications to be aware of."),
});
export type Supplement = z.infer<typeof SupplementSchema>;

export const SystemBreakdownSchema = z.object({
  name: z.string().describe('Physiological domain, e.g. "Cardiovascular Health".'),
  status: z
    .enum(["OPTIMAL", "GOOD", "ATTENTION", "CONCERN"])
    .describe("Overall standing of this system."),
  detail: z.string().describe("Plain-language explanation for this system."),
});
export type SystemBreakdown = z.infer<typeof SystemBreakdownSchema>;

export const AnalysisResultSchema = z.object({
  summary: z
    .string()
    .describe("Empathetic, non-alarmist executive summary in plain language."),
  systems: z.array(SystemBreakdownSchema),
  supplements: z.array(SupplementSchema),
  dos: z.array(z.string()).describe('"What to start doing" — positive, tailored habits.'),
  donts: z.array(z.string()).describe('"What to avoid" — triggers/habits to minimize.'),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
