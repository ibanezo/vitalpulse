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

/**
 * Text label for a stored status. Status is never shown by colour alone
 * (DESIGN.md › Status); direction is a separate symbol so it can be hidden
 * from screen readers, which already hear "Below range".
 */
const STATUS_LABEL: Record<BiomarkerStatus, { label: string; symbol?: string }> = {
  OPTIMAL: { label: "Optimal" },
  NORMAL: { label: "In range" },
  LOW: { label: "Below range", symbol: "↓" },
  HIGH: { label: "Above range", symbol: "↑" },
  CRITICAL: { label: "Critical" },
};

const TONE_BADGE: Record<Tone, string> = {
  good: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  bad: "bg-bad-bg text-bad",
  neutral: "bg-stone text-ink-2",
};

const TONE_TEXT: Record<Tone, string> = {
  good: "text-ok",
  warn: "text-warn",
  bad: "text-bad",
  neutral: "text-ink-2",
};

const TONE_DOT: Record<Tone, string> = {
  good: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  neutral: "bg-ink-3",
};

export function statusTone(status: string): Tone {
  return STATUS_TONE[status as BiomarkerStatus] ?? "neutral";
}

export function statusLabel(status: string): { label: string; symbol?: string } {
  return STATUS_LABEL[status as BiomarkerStatus] ?? { label: status };
}

export function statusBadgeClass(status: string): string {
  return TONE_BADGE[statusTone(status)];
}

export function statusTextClass(status: string): string {
  return TONE_TEXT[statusTone(status)];
}

export function statusDotClass(status: string): string {
  return TONE_DOT[statusTone(status)];
}

/** Analysis body-system statuses → label + tone. */
const SYSTEM_STATUS: Record<string, { label: string; tone: Tone }> = {
  OPTIMAL: { label: "Optimal", tone: "good" },
  GOOD: { label: "Good", tone: "good" },
  ATTENTION: { label: "Needs attention", tone: "warn" },
  CONCERN: { label: "Concern", tone: "bad" },
};

export function systemStatus(status: string): { label: string; className: string } {
  const s = SYSTEM_STATUS[status] ?? { label: status, tone: "neutral" as Tone };
  return { label: s.label, className: TONE_BADGE[s.tone] };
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

/**
 * Geometry for the range meter: the reference band and the value's position on a
 * scale that extends 25% beyond the range on both sides, so out-of-range values
 * stay visible. A one-sided "< max" range is drawn from 0. Returns null when there
 * is no numeric value or no upper bound to draw against (e.g. "> 40").
 */
export function rangeMeter(b: BiomarkerLike): { bandLeft: number; bandWidth: number; dot: number } | null {
  if (b.value == null || b.refMax == null) return null;
  const min = b.refMin ?? (b.value >= 0 && b.refMax > 0 ? 0 : null);
  if (min == null || b.refMax <= min) return null;
  const span = b.refMax - min;
  const lo = min - span * 0.25;
  const hi = b.refMax + span * 0.25;
  const pct = (x: number) => Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100));
  return { bandLeft: pct(min), bandWidth: pct(b.refMax) - pct(min), dot: pct(b.value) };
}

/** Number without trailing noise (2 decimals max). */
export function formatNumber(n: number): string {
  return trimNum(n);
}

function trimNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}
