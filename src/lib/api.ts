import { NextResponse } from "next/server";
import { z } from "zod";
import type { AnalysisResult, Supplement, SystemBreakdown } from "./types";

/** Standard JSON success response. */
export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

/** Standard JSON error response. */
export function fail(status: number, message: string, extra?: unknown) {
  return NextResponse.json({ error: message, details: extra }, { status });
}

/** Map common errors (Zod, generic) to a sensible HTTP response. */
export function handleError(err: unknown) {
  if (err instanceof z.ZodError) {
    return fail(422, "Validation failed.", err.issues);
  }
  const message = err instanceof Error ? err.message : "Unexpected error.";
  // 502 for upstream LLM issues, 500 otherwise.
  const isLlm = /LLM|Ollama|local model/i.test(message);
  return fail(isLlm ? 502 : 500, message);
}

/** Flatten an AnalysisResult into the Analysis model's JSON string columns. */
export function serializeAnalysis(a: AnalysisResult) {
  return {
    summary: a.summary,
    supplementsJson: JSON.stringify(a.supplements),
    dosJson: JSON.stringify(a.dos),
    dontsJson: JSON.stringify(a.donts),
    systemsJson: JSON.stringify(a.systems),
  };
}

/** Rehydrate an Analysis DB record into a structured API shape. */
export function deserializeAnalysis(record: {
  id: string;
  summary: string;
  supplementsJson: string;
  dosJson: string;
  dontsJson: string;
  systemsJson: string | null;
  createdAt: Date;
}) {
  return {
    id: record.id,
    summary: record.summary,
    supplements: safeParse<Supplement[]>(record.supplementsJson, []),
    dos: safeParse<string[]>(record.dosJson, []),
    donts: safeParse<string[]>(record.dontsJson, []),
    systems: safeParse<SystemBreakdown[]>(record.systemsJson, []),
    createdAt: record.createdAt,
  };
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
