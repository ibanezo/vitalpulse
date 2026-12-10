import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

// ---------------------------------------------------------------------------
// Reference metadata for each biomarker (drives auto status computation)
// ---------------------------------------------------------------------------
type Meta = {
  unit: string;
  refMin: number | null;
  refMax: number | null;
  category: string;
  higherBetter?: boolean;
  lowerBetter?: boolean;
};

const META: Record<string, Meta> = {
  "Vitamin D (25-OH)": { unit: "ng/mL", refMin: 30, refMax: 100, category: "Vitamins & Minerals", higherBetter: true },
  "Vitamin B12": { unit: "pg/mL", refMin: 200, refMax: 900, category: "Vitamins & Minerals", higherBetter: true },
  Magnesium: { unit: "mg/dL", refMin: 1.7, refMax: 2.2, category: "Vitamins & Minerals" },
  Ferritin: { unit: "ng/mL", refMin: 30, refMax: 300, category: "Blood Count", higherBetter: true },
  Hemoglobin: { unit: "g/dL", refMin: 13.5, refMax: 17.5, category: "Blood Count" },
  "Total Cholesterol": { unit: "mg/dL", refMin: 125, refMax: 200, category: "Lipids", lowerBetter: true },
  "LDL Cholesterol": { unit: "mg/dL", refMin: 0, refMax: 100, category: "Lipids", lowerBetter: true },
  "HDL Cholesterol": { unit: "mg/dL", refMin: 40, refMax: 90, category: "Lipids", higherBetter: true },
  Triglycerides: { unit: "mg/dL", refMin: 0, refMax: 150, category: "Lipids", lowerBetter: true },
  HbA1c: { unit: "%", refMin: 4, refMax: 5.6, category: "Metabolic", lowerBetter: true },
  "Fasting Glucose": { unit: "mg/dL", refMin: 70, refMax: 99, category: "Metabolic", lowerBetter: true },
  hsCRP: { unit: "mg/L", refMin: 0, refMax: 3, category: "Inflammation", lowerBetter: true },
  TSH: { unit: "mIU/L", refMin: 0.4, refMax: 4, category: "Thyroid" },
};

function statusFor(v: number, m: Meta): string {
  const belowMin = m.refMin != null && v < m.refMin;
  const aboveMax = m.refMax != null && v > m.refMax;
  if (m.higherBetter) {
    if (belowMin) return v < (m.refMin as number) * 0.6 ? "CRITICAL" : "LOW";
    return "OPTIMAL";
  }
  if (m.lowerBetter) {
    if (aboveMax) return v > (m.refMax as number) * 1.5 ? "CRITICAL" : "HIGH";
    return "OPTIMAL";
  }
  if (belowMin) return v < (m.refMin as number) * 0.6 ? "CRITICAL" : "LOW";
  if (aboveMax) return v > (m.refMax as number) * 1.5 ? "CRITICAL" : "HIGH";
  if (m.refMin != null && m.refMax != null) {
    const span = m.refMax - m.refMin;
    if (v >= m.refMin + 0.15 * span && v <= m.refMax - 0.15 * span) return "OPTIMAL";
  }
  return "NORMAL";
}

function markers(values: Record<string, number>) {
  return Object.entries(values).map(([name, value]) => {
    const m = META[name];
    return {
      name,
      value,
      stringValue: null,
      unit: m.unit,
      refMin: m.refMin,
      refMax: m.refMax,
      refText: null,
      category: m.category,
      status: statusFor(value, m),
    };
  });
}

// Three blood panels over a year — values trend toward improvement.
const BLOOD_PANELS: { title: string; date: string; values: Record<string, number> }[] = [
  {
    title: "Annual Blood Panel",
    date: "2025-02-10",
    values: {
      "Vitamin D (25-OH)": 14.2, "Vitamin B12": 310, Magnesium: 1.8,
      Ferritin: 42, Hemoglobin: 14.6, "Total Cholesterol": 234,
      "LDL Cholesterol": 158, "HDL Cholesterol": 41, Triglycerides: 186,
      HbA1c: 5.8, "Fasting Glucose": 101, hsCRP: 4.2, TSH: 2.4,
    },
  },
  {
    title: "Mid-Year Blood Panel",
    date: "2025-08-18",
    values: {
      "Vitamin D (25-OH)": 23.5, "Vitamin B12": 402, Magnesium: 1.9,
      Ferritin: 58, Hemoglobin: 14.9, "Total Cholesterol": 212,
      "LDL Cholesterol": 132, "HDL Cholesterol": 46, Triglycerides: 158,
      HbA1c: 5.6, "Fasting Glucose": 96, hsCRP: 2.6, TSH: 2.1,
    },
  },
  {
    title: "Winter Blood Panel",
    date: "2026-02-05",
    values: {
      "Vitamin D (25-OH)": 36.4, "Vitamin B12": 520, Magnesium: 2.0,
      Ferritin: 78, Hemoglobin: 15.1, "Total Cholesterol": 194,
      "LDL Cholesterol": 108, "HDL Cholesterol": 54, Triglycerides: 132,
      HbA1c: 5.3, "Fasting Glucose": 91, hsCRP: 1.3, TSH: 1.9,
    },
  },
];

const LATEST_ANALYSIS = {
  summary:
    "Your latest results show clear, encouraging progress. Vitamin D has climbed from a deficient 14 ng/mL a year ago into the healthy range at 36 ng/mL, your cholesterol and triglycerides have normalized, and inflammation (hsCRP) has dropped substantially. A few markers are still worth nudging — LDL is at the upper edge of optimal and HDL, while improved, could be a little higher. Overall this is a strong trajectory; keep doing what you're doing.",
  systems: [
    { name: "Cardiovascular Health", status: "GOOD", detail: "Total cholesterol and triglycerides are back in range and HDL is rising. LDL (108 mg/dL) is close to optimal — a little more fiber and activity will help." },
    { name: "Immune System & Inflammation", status: "OPTIMAL", detail: "hsCRP has fallen from 4.2 to 1.3 mg/L, indicating meaningfully lower systemic inflammation." },
    { name: "Energy & Metabolism", status: "OPTIMAL", detail: "HbA1c (5.3%) and fasting glucose (91 mg/dL) sit comfortably in the healthy range." },
    { name: "Micronutrient Balance", status: "GOOD", detail: "Vitamin D and B12 are now sufficient; magnesium and ferritin are solid. Maintain current intake." },
  ],
  supplements: [
    { name: "Vitamin D3 + K2", dosage: "2000 IU daily with a fat-containing meal", rationale: "Vitamin D reached 36 ng/mL — a maintenance dose keeps you in the optimal 40–60 range through winter.", precaution: "Re-test in 6 months; K2 supports proper calcium handling alongside D3." },
    { name: "Omega-3 (EPA/DHA)", dosage: "1–2 g daily with food", rationale: "Supports the continued improvement in triglycerides and HDL.", precaution: "Consult your doctor if you take blood thinners." },
    { name: "Psyllium Fiber", dosage: "5 g daily before a meal", rationale: "LDL at 108 mg/dL is just above optimal; soluble fiber helps bring it down.", precaution: "Take with plenty of water; separate from medications by ~2 hours." },
  ],
  dos: [
    "Keep getting 15–20 minutes of midday sunlight several times per week.",
    "Continue prioritizing oily fish, olive oil, nuts, and legumes (Mediterranean pattern).",
    "Maintain 150+ minutes of moderate activity weekly to keep raising HDL.",
    "Add a daily serving of oats or beans for soluble fiber.",
  ],
  donts: [
    "Avoid trans fats and heavily processed/fried foods.",
    "Limit refined sugar and sugary drinks to protect your improved HbA1c.",
    "Don't stop Vitamin D over winter — that's when levels typically dip.",
    "Avoid excessive alcohol, which raises triglycerides.",
  ],
};

async function main() {
  // Reset (cascade removes biomarkers + analyses).
  await prisma.medicalReport.deleteMany();

  // Blood panels (attach the analysis to the most recent one).
  for (let i = 0; i < BLOOD_PANELS.length; i++) {
    const p = BLOOD_PANELS[i];
    const isLatest = i === BLOOD_PANELS.length - 1;
    await prisma.medicalReport.create({
      data: {
        title: p.title,
        category: "General Blood Panel",
        testDate: new Date(p.date),
        biomarkers: { create: markers(p.values) },
        ...(isLatest
          ? {
              analysis: {
                create: {
                  summary: LATEST_ANALYSIS.summary,
                  supplementsJson: JSON.stringify(LATEST_ANALYSIS.supplements),
                  dosJson: JSON.stringify(LATEST_ANALYSIS.dos),
                  dontsJson: JSON.stringify(LATEST_ANALYSIS.donts),
                  systemsJson: JSON.stringify(LATEST_ANALYSIS.systems),
                },
              },
            }
          : {}),
      },
    });
  }

  // Allergy test (qualitative results).
  await prisma.medicalReport.create({
    data: {
      title: "Environmental Allergy Panel",
      category: "Allergy Test",
      testDate: new Date("2025-05-22"),
      biomarkers: {
        create: [
          { name: "IgE Dust Mite (D. pteronyssinus)", value: 18.4, stringValue: "Positive", unit: "kU/L", refMin: null, refMax: 0.35, refText: "< 0.35 (Negative)", category: "Allergies", status: "HIGH" },
          { name: "IgE Cat Dander", value: 3.2, stringValue: "Positive", unit: "kU/L", refMin: null, refMax: 0.35, refText: "< 0.35 (Negative)", category: "Allergies", status: "HIGH" },
          { name: "IgE Grass Pollen (Timothy)", value: 0.9, stringValue: "Weakly Positive", unit: "kU/L", refMin: null, refMax: 0.35, refText: "< 0.35 (Negative)", category: "Allergies", status: "LOW" },
          { name: "IgE Peanut", value: 0.1, stringValue: "Negative", unit: "kU/L", refMin: null, refMax: 0.35, refText: "< 0.35 (Negative)", category: "Allergies", status: "OPTIMAL" },
          { name: "Total IgE", value: 212, stringValue: null, unit: "kU/L", refMin: 0, refMax: 100, refText: null, category: "Allergies", status: "HIGH" },
        ],
      },
    },
  });

  // Hormone panel.
  await prisma.medicalReport.create({
    data: {
      title: "Hormone Panel",
      category: "Hormone Panel",
      testDate: new Date("2025-11-03"),
      biomarkers: {
        create: [
          { name: "Total Testosterone", value: 512, stringValue: null, unit: "ng/dL", refMin: 300, refMax: 1000, refText: null, category: "Hormones", status: "OPTIMAL" },
          { name: "Free Testosterone", value: 9.1, stringValue: null, unit: "pg/mL", refMin: 8.7, refMax: 25.1, refText: null, category: "Hormones", status: "LOW" },
          { name: "Cortisol (AM)", value: 21.4, stringValue: null, unit: "µg/dL", refMin: 6, refMax: 18.4, refText: null, category: "Hormones", status: "HIGH" },
          { name: "DHEA-S", value: 285, stringValue: null, unit: "µg/dL", refMin: 138, refMax: 475, refText: null, category: "Hormones", status: "OPTIMAL" },
          { name: "Estradiol", value: 28, stringValue: null, unit: "pg/mL", refMin: 10, refMax: 40, refText: null, category: "Hormones", status: "OPTIMAL" },
        ],
      },
    },
  });

  const reports = await prisma.medicalReport.count();
  const biomarkers = await prisma.biomarker.count();
  const analyses = await prisma.analysis.count();
  console.log(
    `Seeded ${reports} reports, ${biomarkers} biomarkers, ${analyses} analysis.`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
