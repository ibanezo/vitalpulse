/**
 * Unit conversion for trend charts.
 *
 * Labs report the same marker in different units — US labs in mg/dL, Swiss and
 * German labs in SI units (mmol/L, µmol/L, g/L). Stored values are kept exactly
 * as printed; the trend view converts every point to one unit so the line is
 * meaningful. Only well-established conversions for common markers are listed;
 * anything unknown is left out of the chart rather than plotted wrongly.
 */
import { canonicalName } from "./biomarker-names";

/** Spellings of the same unit. */
function normUnit(raw: string | null | undefined): string {
  return (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/µ|μ/g, "u")
    .replace(/\s+/g, "")
    .replace(/^[x×*]?10\^?(9|12)\/l$/, "10^$1/l") // x10^9/L, ×10^9/L, 10^9/L
    .replace(/^ug\/l$/, "ng/ml")             // µg/L == ng/mL
    .replace(/^mu\/l$/, "miu/l")             // mU/L == mIU/L
    .replace(/^uiu\/ml$/, "miu/l");          // µIU/mL == mIU/L
}

/** Cell counts: "G/L" (giga/L) and "T/L" (tera/L) here mean ×10⁹/L and ×10¹²/L, not grams. */
const COUNT_9 = { "10^9/l": 1, "g/l": 1, "/nl": 1 };

/** For a canonical marker: factor that converts each unit → the reference unit (factor 1). */
const FACTORS: Record<string, Record<string, number>> = {
  Platelets: COUNT_9,
  "White Blood Cells": COUNT_9,
  Neutrophils: COUNT_9,
  Lymphocytes: COUNT_9,
  "Red Blood Cells": { "10^12/l": 1, "t/l": 1, "/pl": 1 },
  Hemoglobin: { "g/dl": 1, "g/l": 0.1, "mmol/l": 1.611 },
  "Total Cholesterol": { "mg/dl": 1, "mmol/l": 38.67 },
  "LDL Cholesterol": { "mg/dl": 1, "mmol/l": 38.67 },
  "HDL Cholesterol": { "mg/dl": 1, "mmol/l": 38.67 },
  "Non-HDL Cholesterol": { "mg/dl": 1, "mmol/l": 38.67 },
  Triglycerides: { "mg/dl": 1, "mmol/l": 88.57 },
  "Fasting Glucose": { "mg/dl": 1, "mmol/l": 18.016 },
  Creatinine: { "mg/dl": 1, "umol/l": 1 / 88.4 },
  "Uric Acid": { "mg/dl": 1, "umol/l": 1 / 59.48 },
  "Vitamin B12": { "pg/ml": 1, "pmol/l": 1.355 },
  "Vitamin D (25-OH)": { "ng/ml": 1, "nmol/l": 1 / 2.496 },
  Folate: { "ng/ml": 1, "nmol/l": 1 / 2.266 },
  Iron: { "ug/dl": 1, "umol/l": 5.585 },
  Calcium: { "mg/dl": 1, "mmol/l": 4.008 },
  Magnesium: { "mg/dl": 1, "mmol/l": 2.431 },
  Testosterone: { "ng/dl": 1, "nmol/l": 28.84 },
  Cortisol: { "ug/dl": 1, "nmol/l": 1 / 27.59 },
  "Free T4": { "ng/dl": 1, "pmol/l": 1 / 12.87 },
  Urea: { "mg/dl": 1, "mmol/l": 2.801 }, // BUN
};

/** Factor to convert a value of `marker` from unit `from` to unit `to`, or null if unknown. */
export function conversionFactor(marker: string, from: string | null | undefined, to: string | null | undefined): number | null {
  const f = normUnit(from), t = normUnit(to);
  if (f === t) return 1;
  const table = FACTORS[canonicalName(marker)];
  if (!table || !(f in table) || !(t in table)) return null;
  return table[f] / table[t];
}

/** Pick the unit most points already use (ties: the most recent point's unit). */
export function dominantUnit(units: Array<string | null | undefined>): string | null {
  const counts = new Map<string, { n: number; raw: string | null; last: number }>();
  units.forEach((u, i) => {
    const k = normUnit(u);
    const e = counts.get(k) ?? { n: 0, raw: u ?? null, last: i };
    counts.set(k, { n: e.n + 1, raw: e.raw, last: i });
  });
  let best: { n: number; raw: string | null; last: number } | null = null;
  for (const e of counts.values()) if (!best || e.n > best.n || (e.n === best.n && e.last > best.last)) best = e;
  return best?.raw ?? null;
}
