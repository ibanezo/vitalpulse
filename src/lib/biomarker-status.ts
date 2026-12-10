import type { BiomarkerStatus } from "./types";

/**
 * Deterministic biomarker status.
 *
 * Whether a number sits inside its reference range is arithmetic, not judgement,
 * so we never let the model decide it: small local models regularly mislabel
 * in-range values as HIGH (or the reverse). The proposed status (from the model
 * or the user) is only used where arithmetic can't decide:
 *   - qualitative results or values without a numeric range → proposed status kept
 *   - in range → OPTIMAL is kept if proposed, otherwise NORMAL
 *   - out of range → LOW / HIGH, or CRITICAL if that was explicitly proposed
 */
/** Result/reference words meaning "nothing found" (English, German, French). */
const NEGATIVE =
  /^(neg(ative?|ativ)?|non[- ]?reactive|not detected|nicht nachweisbar|absent|none|negatif|n[ée]gatif|unauff[aä]llig)\.?$/i;

export function computeStatus(input: {
  value: number | null | undefined;
  refMin: number | null | undefined;
  refMax: number | null | undefined;
  proposed: BiomarkerStatus;
  /** Qualitative result, e.g. "Positive", "Trace", "Negative". */
  stringValue?: string | null;
  refText?: string | null;
}): BiomarkerStatus {
  const { value, refMin, refMax, proposed } = input;

  // Qualitative result against a "Negative"-type reference: a negative result is
  // normal, anything else ("Positive", "Trace", "Reactive"…) is out of range.
  const word = input.stringValue?.trim();
  const ref = input.refText?.trim().replace(/\s*\(.*\)\s*$/, "");
  if ((typeof value !== "number" || !Number.isFinite(value)) && word && ref && NEGATIVE.test(ref)) {
    if (NEGATIVE.test(word)) return proposed === "OPTIMAL" ? "OPTIMAL" : "NORMAL";
    return proposed === "CRITICAL" ? "CRITICAL" : "HIGH";
  }
  const hasMin = typeof refMin === "number" && Number.isFinite(refMin);
  const hasMax = typeof refMax === "number" && Number.isFinite(refMax);

  if (typeof value !== "number" || !Number.isFinite(value) || (!hasMin && !hasMax)) {
    return proposed;
  }

  // A malformed range (min > max) can't be trusted either way.
  if (hasMin && hasMax && (refMin as number) > (refMax as number)) return proposed;

  const below = hasMin && value < (refMin as number);
  const above = hasMax && value > (refMax as number);

  if (below || above) {
    if (proposed === "CRITICAL") return "CRITICAL";
    return below ? "LOW" : "HIGH";
  }

  return proposed === "OPTIMAL" ? "OPTIMAL" : "NORMAL";
}

/**
 * Derive numeric bounds from a one-sided reference text such as "<200", "> 40",
 * "≤ 50" or "<1,0". Models store these inconsistently — sometimes only as text,
 * sometimes with a bogus second bound (">40" stored as 40–40) — so when the text
 * is a plain one-sided limit it is authoritative: it sets that bound and clears an
 * opposite bound that contradicts it. Anything more complex is left alone.
 */
export function rangeFromText<T extends {
  refMin?: number | null;
  refMax?: number | null;
  refText?: string | null;
}>(b: T): T {
  if (!b.refText) return b;
  const m = b.refText.trim().match(/^([<>]=?|[≤≥])\s*(-?\d+(?:[.,]\d+)?)\s*(?:\(.*\))?\s*[a-zA-Zµ/%.\d^]*$/);
  if (!m) return b;
  const n = Number(m[2].replace(",", "."));
  if (!Number.isFinite(n)) return b;
  const upper = m[1].startsWith("<") || m[1] === "≤";
  return upper
    ? { ...b, refMax: n, refMin: b.refMin != null && b.refMin < n ? b.refMin : null }
    : { ...b, refMin: n, refMax: b.refMax != null && b.refMax > n ? b.refMax : null };
}
