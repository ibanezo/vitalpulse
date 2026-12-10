import type { BiomarkerStatus } from "./types";

export interface BiomarkerLike {
  value: number | null;
  stringValue: string | null;
  unit: string | null;
  refMin: number | null;
  refMax: number | null;
  refText: string | null;
  status: string;
}

type Tone = "good" | "warn" | "bad" | "neutral";

const STATUS_TONE: Record<BiomarkerStatus, Tone> = {
  OPTIMAL: "good",
  NORMAL: "good",
  LOW: "warn",
  HIGH: "warn",
  CRITICAL: "bad",
};

const TONE_BADGE: Record<Tone, string> = {
  good: "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  warn: "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300",
  bad: "border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300",
  neutral: "border-border bg-muted text-muted-foreground",
};

const TONE_DOT: Record<Tone, string> = {
  good: "bg-emerald-500",
  warn: "bg-amber-500",
  bad: "bg-rose-500",
  neutral: "bg-muted-foreground",
};

export function statusTone(status: string): Tone {
  return STATUS_TONE[status as BiomarkerStatus] ?? "neutral";
}

export function statusBadgeClass(status: string): string {
  return TONE_BADGE[statusTone(status)];
}

export function statusDotClass(status: string): string {
  return TONE_DOT[statusTone(status)];
}

export function isFlagged(status: string): boolean {
  return status === "LOW" || status === "HIGH" || status === "CRITICAL";
}

/** Human-readable value ("18.5 ng/mL" or "Positive"). */
export function formatValue(b: BiomarkerLike): string {
  if (b.value != null) {
    return b.unit ? `${trimNum(b.value)} ${b.unit}` : trimNum(b.value);
  }
  return b.stringValue ?? "—";
}

/** Human-readable reference range. */
export function formatRange(b: BiomarkerLike): string {
  if (b.refText) return b.refText;
  if (b.refMin != null && b.refMax != null)
    return `${trimNum(b.refMin)}–${trimNum(b.refMax)}`;
  if (b.refMin != null) return `≥ ${trimNum(b.refMin)}`;
  if (b.refMax != null) return `≤ ${trimNum(b.refMax)}`;
  return "—";
}

/**
 * Position of a value within its reference range, 0–100, for a mini-meter.
 * Returns null when there's no numeric range to plot against.
 */
export function rangePercent(b: BiomarkerLike): number | null {
  if (b.value == null || b.refMin == null || b.refMax == null) return null;
  if (b.refMax <= b.refMin) return null;
  const pct = ((b.value - b.refMin) / (b.refMax - b.refMin)) * 100;
  return Math.max(0, Math.min(100, pct));
}

function trimNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}
