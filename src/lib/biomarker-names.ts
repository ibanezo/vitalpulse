/**
 * Biomarker name matching across labs and languages.
 *
 * The same marker is printed many ways — "Vitamin D (25-OH)", "25-OH Vitamin D",
 * "S-25-OH-Vitamin D3", "Ferritin (Serum)", "Hämoglobin". Trends must link them,
 * so every biomarker resolves to a canonical display name and a stable key:
 *   1. a curated alias table (English, German, French and common abbreviations)
 *   2. otherwise the model's `standardName` (English name it read from the report)
 *   3. otherwise the printed name
 * Matching is word-order-, case-, accent- and punctuation-insensitive and ignores
 * specimen words like "serum" or Swiss/German prefixes like "S-" / "P-".
 */

const ALIASES: Record<string, string[]> = {
  "Vitamin D (25-OH)": ["25-hydroxyvitamin d", "25-oh vitamin d3", "vitamin d3 (25-oh)", "vitamin d", "vitamin d3", "calcidiol", "25 oh d", "vitamin d 25 hydroxy"],
  "Vitamin B12": ["b12", "cobalamin", "cobalamine", "vitamin b 12", "cyanocobalamin"],
  Folate: ["folic acid", "folsaure", "folsäure", "acide folique", "folat"],
  Ferritin: ["ferritine"],
  Iron: ["eisen", "fer", "serum iron"],
  Transferrin: ["transferrine"],
  "Transferrin Saturation": ["transferrinsattigung", "transferrinsättigung", "tsat"],
  Magnesium: ["mg"],
  Calcium: ["kalzium", "ca"],
  Potassium: ["kalium", "k"],
  Sodium: ["natrium", "na"],
  Zinc: ["zink"],
  Hemoglobin: ["haemoglobin", "hämoglobin", "hemoglobine", "hb", "hgb"],
  Hematocrit: ["haematocrit", "hämatokrit", "hct", "hk"],
  "White Blood Cells": ["wbc", "leukocytes", "leukozyten", "leucocytes"],
  "Red Blood Cells": ["rbc", "erythrocytes", "erythrozyten", "erythrocytes count"],
  Platelets: ["plt", "thrombocytes", "thrombozyten", "plaquettes"],
  HbA1c: ["hba1c", "glycated hemoglobin", "glycosylated hemoglobin", "hämoglobin a1c", "a1c"],
  "Fasting Glucose": ["glucose", "glukose", "blood glucose", "nuchternglukose", "nüchternglukose", "fasting blood sugar", "glycemie"],
  Insulin: ["insuline"],
  "Total Cholesterol": ["cholesterol", "cholesterin", "gesamtcholesterin", "cholesterol total"],
  "LDL Cholesterol": ["ldl", "ldl-c", "ldl cholesterin", "ldl-cholesterol"],
  "HDL Cholesterol": ["hdl", "hdl-c", "hdl cholesterin", "hdl-cholesterol"],
  Triglycerides: ["triglyceride", "triglyzeride", "triglycerides", "tg"],
  hsCRP: ["hs-crp", "high sensitivity crp", "high-sensitivity c-reactive protein", "crp hs"],
  CRP: ["c-reactive protein", "c-reaktives protein", "proteine c reactive"],
  TSH: ["thyrotropin", "thyroid stimulating hormone"],
  "Free T4": ["ft4", "freies t4", "free thyroxine", "t4 libre"],
  "Free T3": ["ft3", "freies t3", "free triiodothyronine", "t3 libre"],
  Creatinine: ["kreatinin", "creatinine serum", "crea"],
  eGFR: ["gfr", "egfr ckd-epi", "estimated gfr"],
  Urea: ["harnstoff", "bun", "blood urea nitrogen"],
  "Uric Acid": ["harnsaure", "harnsäure", "acide urique"],
  ALT: ["alat", "gpt", "sgpt", "alanine aminotransferase"],
  AST: ["asat", "got", "sgot", "aspartate aminotransferase"],
  GGT: ["gamma-gt", "gamma gt", "γ-gt", "gamma-glutamyltransferase"],
  "Alkaline Phosphatase": ["alp", "alkalische phosphatase", "ap"],
  Bilirubin: ["total bilirubin", "bilirubin gesamt"],
  Testosterone: ["testosteron"],
  Cortisol: ["kortisol"],
  "Total IgE": ["ige total", "gesamt-ige", "ige"],
};

/** Words that describe the sample, not the marker. */
const FILLER = new Set(["serum", "plasma", "blood", "whole", "level", "levels", "s", "p", "b", "im", "in"]);

export function normalizeName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/γ/g, "gamma")
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !FILLER.has(t))
    .sort()
    .join(" ");
}

const LOOKUP: Map<string, string> = (() => {
  const map = new Map<string, string>();
  for (const [canonical, variants] of Object.entries(ALIASES)) {
    for (const v of [canonical, ...variants]) {
      const key = normalizeName(v);
      if (key && !map.has(key)) map.set(key, canonical);
    }
  }
  return map;
})();

/** Canonical display name for a biomarker. */
export function canonicalName(name: string, standardName?: string | null): string {
  return (
    LOOKUP.get(normalizeName(name)) ??
    (standardName ? LOOKUP.get(normalizeName(standardName)) : undefined) ??
    (standardName?.trim() || name.trim())
  );
}

/** Stable matching key: equal for every spelling of the same biomarker. */
export function canonicalKey(name: string, standardName?: string | null): string {
  return normalizeName(canonicalName(name, standardName));
}
