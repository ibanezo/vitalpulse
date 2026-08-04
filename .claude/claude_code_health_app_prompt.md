# Claude Code Master Prompt: Personal Health Analyzer & Biomarker Dashboard

Create a complete, modern, production-ready web application named **"VitalPulse"** (Personal Health & Biomarker Tracker).

The core goal of this web app is to allow users to upload medical test documents (e.g., blood panel PDFs, lab results, allergy tests, hormone panels) via an intuitive interface, automatically parse/extract health metrics and biomarker values, persist them into a organized database, and present an interactive dashboard featuring digital result tables, contextual health analysis, personalized supplement suggestions, and actionable lifestyle/dietary recommendations (what to do vs. what to avoid).

---

## 1. Tech Stack & Architecture

- **Framework**: Next.js 14+ (App Router, TypeScript, React 18+).
- **UI & Styling**: Tailwind CSS + Shadcn UI components (Card, Table, Dialog, Tabs, Badge, Progress, Toast, Select, Button, Alert).
- **Icons**: Lucide React.
- **Database / ORM**: SQLite via Prisma ORM (or Drizzle ORM) for lightweight, zero-config local storage.
- **Document Parsing & Extraction**:
  - `pdf-parse` / `pdfjs-dist` for extracting text from uploaded PDFs/images.
  - LLM Integration (OpenAI API / Anthropic SDK) with Structured Output (JSON Schema/Zod) to parse messy medical report text into strongly typed JSON data.
- **Data Visualization**: Recharts for historical biomarker trend lines (e.g., tracking Vitamin D or Cholesterol over time).

---

## 2. Key Features & Workflows

### Module A: Document Upload & Smart Extraction
1. **File Upload Interface**:
   - Drag-and-drop zone accepting `.pdf`, `.png`, `.jpg`, `.csv`.
   - Option to select document type (e.g., General Blood Panel, Allergy Test, Hormone Panel, Microbiome / Gut Health, Other).
   - Date picker for test date (defaults to file creation date or parsed date).
2. **AI-Powered Extraction Engine**:
   - Extract raw text from uploaded files.
   - Send extracted text to LLM structured parser to output:
     - Biomarker Name (e.g., "Vitamin D (25-OH)", "Ferritin", "IgE Dust Mite")
     - Value (Numeric or String, e.g., `18.5`, `Positive`)
     - Unit (e.g., `ng/mL`, `mg/dL`, `IU/L`)
     - Reference Standard Range (e.g., `30.0 - 100.0`)
     - Status Indicator (`OPTIMAL`, `NORMAL`, `LOW`, `HIGH`, `CRITICAL`)
     - Category (e.g., `Vitamins & Minerals`, `Lipids`, `Metabolic`, `Allergies`, `Thyroid`, `Hormones`)

### Module B: Digital Results Table & Dashboard
1. **Interactive Results Table**:
   - Tabbed or filterable view by category (All, Blood Tests, Allergies, Hormones, etc.).
   - Search bar to instantly filter biomarkers by name.
   - Status visualizer badges (Green = Optimal, Yellow = Slightly Off, Red = Attention Required).
   - Ability to manually edit, add, or delete any extracted row in case of parsing discrepancies.
2. **Historical Trend Viewer**:
   - For recurring tests (e.g., Vitamin D over 6 months), display a line graph showing changes over time against the standard normal range.

### Module C: Health Analysis & Clinical Insights Engine
1. **Comprehensive Health Summary**:
   - High-level executive summary of overall results written in clear, empathetic, non-alarmist plain language.
   - Highlights key flag areas (out-of-range markers).
2. **System Breakdown**:
   - Analysis grouped by physiological domains (e.g., Cardiovascular Health, Immune System & Inflammation, Energy & Metabolism, Micronutrient Balance).

### Module D: Personalized Action Plan (Supplements & Lifestyle)
1. **Targeted Supplement Recommendations**:
   - Structured list of recommended supplements based *specifically* on deficient or suboptimal biomarkers.
   - Includes:
     - **Supplement Name** (e.g., *Vitamin D3 + K2*, *Magnesium Glycinate*)
     - **Suggested Dosage & Timing** (e.g., *5000 IU daily with meal containing fat*)
     - **Rationale** (e.g., *"Your Vitamin D is at 18.5 ng/mL, which is below the optimal threshold of 30 ng/mL."*)
     - **Precaution / Contraindications Note**
2. **Do's & Don'ts (Actionable Lifestyle & Diet Guidelines)**:
   - **What to Start Doing (Do's)**: Clear, positive habits, dietary changes, and exercises tailored to the results (e.g., *"Increase intake of wild-caught salmon and flaxseeds for Omega-3 index optimization"*).
   - **What to Avoid (Don'ts)**: Clear list of dietary triggers, environmental allergens, or habits to minimize based on results (e.g., *"Avoid high-histamine foods during flare-ups"*, *"Limit refined sugar to improve HbA1c"*).

---

## 3. Data Schema Guidelines (Prisma Model Suggestion)

```prisma
model MedicalReport {
  id          String      @id @default(uuid())
  title       String
  category    String      // e.g., "Blood Test", "Allergy Test"
  testDate    DateTime
  rawText     String?
  createdAt   DateTime    @default(now())
  biomarkers  Biomarker[]
  analysis    Analysis?
}

model Biomarker {
  id           String        @id @default(uuid())
  reportId     String
  report       MedicalReport @relation(fields: [reportId], references: [id], onDelete: Cascade)
  name         String
  value        Float?
  stringValue  String?       // For qualitative tests (e.g., "Positive", "Reactive")
  unit         String?
  refMin       Float?
  refMax       Float?
  refText      String?       // Textual reference range if non-numeric
  category     String        // e.g., "Vitamins", "Lipids"
  status       String        // "OPTIMAL", "NORMAL", "LOW", "HIGH", "CRITICAL"
}

model Analysis {
  id              String        @id @default(uuid())
  reportId        String        @unique
  report          MedicalReport @relation(fields: [reportId], references: [id], onDelete: Cascade)
  summary         String
  supplementsJson String        // JSON array of supplement recommendations
  dosJson          String        // JSON array of "What to Start Doing"
  dontsJson       String        // JSON array of "What to Avoid"
  createdAt       DateTime      @default(now())
}
```

---

## 4. Safety & UX Rules

1. **Medical Disclaimer Banner**: Prominently display a non-intrusive disclaimer banner:
   > *"Disclaimer: VitalPulse provides informational insights based on uploaded lab data and AI analysis. It does not replace professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider before making major medical, dietary, or supplement decisions."*
2. **Data Privacy**: Store all data locally in the SQLite database. Do not send data to any unauthorized 3rd-party services except the configured local/API LLM for document extraction.
3. **Clean UX/UI Design**:
   - Modern, clean aesthetic (Slate/Emerald/Teal medical theme).
   - Fully responsive layout for desktop and mobile.
   - Smooth loading spinners/skeletons during document processing and AI analysis generation.

---

## 5. Step-by-Step Implementation Instructions

Please proceed step-by-step:
1. **Project Setup**: Initialize Next.js 14 project with Tailwind CSS, TypeScript, and install necessary UI packages (Shadcn UI components, Lucide icons, Recharts, Prisma, SQLite).
2. **Database Setup**: Configure Prisma schema and run initial migrations.
3. **API Routes**:
   - `/api/upload`: Route to handle PDF/Image uploads and trigger parsing.
   - `/api/analyze`: Route to run the health analysis, supplement generation, and Do's/Don'ts rules using LLM structured output.
   - `/api/reports`: CRUD routes for fetching, editing, and deleting reports and biomarkers.
4. **UI Components**:
   - Build Document Upload Dropzone with visual progress.
   - Build Dashboard view containing Summary Cards, Tabbed Biomarker Table, and Trend Graphs.
   - Build Analysis & Recommendations View with clear visual separation for Supplements, Do's, and Don'ts.
5. **Testing & Mock Data**: Seed the database with sample lab test data (e.g., a realistic blood panel PDF/JSON) so the app can be immediately tested and run locally (`npm run dev`).

Start by setting up the project structure, dependencies, and Prisma database schema.
