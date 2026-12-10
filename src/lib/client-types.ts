import type { Supplement, SystemBreakdown } from "./types";

/** JSON-serializable shapes passed from server components to client components. */

export interface ClientBiomarker {
  id: string;
  reportId: string;
  name: string;
  value: number | null;
  stringValue: string | null;
  unit: string | null;
  refMin: number | null;
  refMax: number | null;
  refText: string | null;
  category: string;
  status: string;
  /** Canonical name used for trends (matches across labs/languages). Server-provided. */
  trendName?: string;
}

export interface ClientAnalysis {
  id: string;
  summary: string;
  supplements: Supplement[];
  dos: string[];
  donts: string[];
  systems: SystemBreakdown[];
  createdAt: string;
}

export interface ClientReport {
  id: string;
  title: string;
  category: string;
  testDate: string;
  createdAt: string;
  rawText: string | null;
  biomarkers: ClientBiomarker[];
  analysis: ClientAnalysis | null;
}

/** Editable subset of a biomarker (used by the add/edit dialog). */
export type BiomarkerDraft = Omit<ClientBiomarker, "id" | "reportId">;
