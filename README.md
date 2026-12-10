# VitalPulse — Personal Health & Biomarker Tracker

VitalPulse turns messy lab reports into a clear, interactive health dashboard. You upload a
medical test document (blood panel, allergy test, hormone panel, …); the app extracts each
biomarker, stores it, tracks it over time, and produces plain‑language insights, supplement
suggestions, and tailored do's & don'ts.

**Everything runs locally.** Your data lives in an on‑disk SQLite file, and the AI that reads
your reports is a **free, self‑hosted model** (Ollama) running on your own machine — nothing
is sent to any third‑party cloud service.

> ⚕️ **Disclaimer:** VitalPulse provides informational insights based on uploaded lab data and
> AI analysis. It does **not** replace professional medical advice, diagnosis, or treatment.
> Always consult a qualified healthcare provider before making major medical, dietary, or
> supplement decisions.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [How it works](#how-it-works)
4. [Quick start](#quick-start)
5. [Running the app](#running-the-app)
6. [Using the app](#using-the-app)
7. [Configuration](#configuration)
8. [Project structure](#project-structure)
9. [Data model](#data-model)
10. [API reference](#api-reference)
11. [The local LLM integration](#the-local-llm-integration)
12. [npm scripts](#npm-scripts)
13. [Troubleshooting](#troubleshooting)
14. [Privacy & safety](#privacy--safety)

---

## Features

**Document upload & smart extraction**
- Drag‑and‑drop upload for `.pdf`, `.png`, `.jpg`, `.csv`.
- Choose a document type (General Blood Panel, Allergy Test, Hormone Panel, Microbiome / Gut
  Health, Other) and an optional test date.
- The local LLM extracts each biomarker: name, value (numeric **or** qualitative like
  "Positive"), unit, reference range, physiological category, and a status
  (`OPTIMAL` / `NORMAL` / `LOW` / `HIGH` / `CRITICAL`).

**Digital results & dashboard**
- Summary cards (total biomarkers, in‑range, flagged, categories).
- Searchable, category‑filterable results table with colour‑coded status badges and a small
  "range meter" showing where each value sits inside its reference range.
- Manually **add, edit, or delete** any biomarker to fix parsing discrepancies.
- **Trend viewer**: a Recharts line chart for any biomarker measured across multiple reports,
  drawn against its reference band.

**Health analysis & action plan**
- Empathetic, non‑alarmist executive summary.
- System‑by‑system breakdown (Cardiovascular, Immune & Inflammation, Metabolism, Micronutrients…).
- Targeted supplement suggestions with dosage, rationale, and precautions.
- Clear **Do's** (start doing) and **Don'ts** (avoid) tailored to your results.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router, React 19, TypeScript) |
| Styling / UI | **Tailwind CSS v4**, **shadcn/ui**, Lucide icons |
| Database / ORM | **Prisma 7** + **SQLite** (via the `better-sqlite3` driver adapter) |
| Charts | **Recharts** |
| Document parsing | `pdf-parse` (PDF → text); CSV/TXT decoded directly; images sent to a vision model |
| AI | **Local model via Ollama** over a plain OpenAI‑compatible HTTP API — no vendor SDK |
| Validation | **Zod** (also generates the JSON schema handed to the model) |

---

## How it works

VitalPulse has three server routes that do the heavy lifting, plus a thin, interactive UI.

### Upload → extraction flow

```mermaid
flowchart LR
    A[User uploads file] --> B["/api/upload"]
    B --> C{File type}
    C -->|PDF| D[pdf-parse → text]
    C -->|CSV / TXT| E[decode → text]
    C -->|PNG / JPG| F[base64 → vision model]
    D --> G[Local LLM<br/>structured extraction]
    E --> G
    F --> G
    G --> H[Zod-validated biomarkers]
    H --> I[(SQLite via Prisma)]
    I --> J[Redirect to report dashboard]
```

1. The file is received as `multipart/form-data`.
2. `extractContent()` turns it into either **text** (PDF/CSV/TXT) or an **image payload**.
3. `parseReport()` sends that to the local model with a strict instruction to return JSON
   matching the biomarker schema. The response is parsed robustly and validated with Zod
   (with a one‑shot "repair" retry if the first attempt is malformed).
4. A `MedicalReport` and its `Biomarker` rows are persisted, and the user is taken to the
   report's dashboard.

### Analysis flow

1. On the report page you click **Generate analysis** (the *Analysis & Plan* tab).
2. `/api/analyze` loads the report's biomarkers and asks the local model for a summary,
   system breakdown, supplements, and do's/don'ts.
3. The result is validated and upserted as the report's `Analysis` (stored as JSON columns),
   then rendered.

### Data flow in the UI

Server components read directly from the database via a shared query layer (`src/lib/queries.ts`)
for fast first paint; interactive pieces (upload, editable table, trend chart, analysis panel)
are client components that call the API routes and update in place.

---

## Quick start

### Prerequisites

- **Node.js 20+** (developed on Node 25).
- **[Ollama](https://ollama.com)** — the free local model runtime — for the AI features.

Install and prepare Ollama:

```bash
# macOS
brew install ollama
# (or download from https://ollama.com/download for other platforms)

OLLAMA_CONTEXT_LENGTH=32000 ollama serve   # start the model server with a large context window (keep it running)
ollama pull qwen3:14b        # recommended for extraction + analysis (see below)
ollama pull llama3.2-vision  # OPTIONAL: only needed for image (PNG/JPG) lab reports
```

> Any OpenAI‑compatible local server (LM Studio, llama.cpp, …) works too — just point
> `LLM_BASE_URL` / `LLM_MODEL` at it in `.env` (see [Configuration](#configuration)).

### Install & initialize

```bash
# 1. Install dependencies
npm install

# 2. Create your local env file (defaults already target Ollama)
cp .env.example .env

# 3. Create the SQLite database from the Prisma schema
npx prisma migrate dev

# 4. (Optional) Load realistic sample data so the app isn't empty
npm run db:seed
```

---

## Running the app

```bash
npm run dev
```

Open **http://localhost:3000** (Next.js will pick the next free port — e.g. 3001 — if 3000
is taken; watch the terminal output).

For a production build:

```bash
npm run build
npm run start
```

> **You can explore the seeded data without Ollama.** The sample reports (and one pre‑made
> analysis) render fine offline. Ollama is only contacted when you **upload a new file** or
> **generate a fresh analysis** — and if it's not running, those actions fail gracefully with
> a clear "Is Ollama running?" message instead of crashing.

---

## Using the app

1. **Dashboard (`/`)** — see all your reports as cards (date, marker count, how many are
   flagged, whether an analysis exists) and the upload panel.
2. **Upload** — drag a lab report into the dropzone (or click to browse), pick the document
   type, optionally set the test date, and hit **Upload & Analyze**. A progress bar shows
   extraction status; on success you land on the new report.
3. **Report page (`/reports/:id`)**
   - **Results** tab — the biomarker table. Search by name, filter by category chips, and use
     the ⋯ menu on any row to **edit** or **delete** it. Use **Add biomarker** to insert a row
     manually.
   - **Trends** tab — pick any biomarker that appears in more than one report to see it charted
     over time against its reference band.
   - **Analysis & Plan** tab — generate (or regenerate) the AI health summary, system
     breakdown, supplement suggestions, and do's/don'ts.
   - **Delete report** removes the report and everything under it.

---

## Configuration

All configuration is via `.env` (copy from `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | SQLite database path (relative to the project root) |
| `LLM_BASE_URL` | `http://localhost:11434/v1` | OpenAI‑compatible local endpoint — **must include the `/v1` suffix** |
| `LLM_MODEL` | `qwen2.5` | Model used for text extraction & analysis |
| `LLM_VISION_MODEL` | `llama3.2-vision` | Optional model for image lab reports; leave blank to disable image OCR |
| `LLM_API_KEY` | `ollama` | Ignored by Ollama; some servers (LM Studio) want a placeholder value |
| `LLM_CONTEXT_TOKENS` | `4096` | Context window the server runs with. **Must match** `OLLAMA_CONTEXT_LENGTH` (Ollama's default is 4096). Long reports are split into chunks that fit it |
| `LLM_STRUCTURED_OUTPUT` | `true` | Send `response_format: json_schema` so the server constrains output to the schema. Falls back automatically if the server rejects it |
| `LLM_TIMEOUT_MS` | `180000` | Per-request timeout for model calls |
| `LLM_REASONING_EFFORT` | _(empty)_ | For thinking models (qwen3…): `none` turns thinking off — faster, and with the deterministic status rules no less accurate in testing |

**Tested setup (M2 Max, 64 GB):** `LLM_MODEL="qwen3:14b"`, `LLM_CONTEXT_TOKENS="32000"`,
`LLM_REASONING_EFFORT="none"`, Ollama started with `OLLAMA_CONTEXT_LENGTH=32000`. A 2-page,
49-marker English panel took ~3.5 min (output-bound: the JSON for 49 rows is long) with every
value, unit and range correct; an 18-marker Swiss-German report took ~1.3 min, also fully correct;
an analysis took ~30 s. Smaller models (e.g. `qwen3:8b`) are roughly twice as fast.

**Context window:** Ollama defaults to 4,096 tokens and silently drops the start of longer
prompts. Start it with `OLLAMA_CONTEXT_LENGTH=32000 ollama serve` and set
`LLM_CONTEXT_TOKENS=32000` so most reports fit in one call. With the default, long reports
still work but are split into several (slower) calls, and any call that fills the window
fails with a clear error instead of returning incomplete data.

**Using a different model:** just change `LLM_MODEL` (e.g. `llama3.1`, `mistral`, `phi4`) and
`ollama pull` it. **Using LM Studio instead of Ollama:** start its server and set
`LLM_BASE_URL="http://localhost:1234/v1"` and `LLM_MODEL` to the loaded model's id.

---

## Project structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout: header, disclaimer banner, footer, toasts
│   ├── page.tsx                # Dashboard (upload + report list)
│   ├── reports/[id]/page.tsx   # Report detail page (server component)
│   └── api/
│       ├── upload/route.ts             # POST — file → extract → LLM → persist
│       ├── analyze/route.ts            # POST — reportId → LLM analysis → upsert
│       ├── reports/route.ts            # GET list · POST create (manual)
│       ├── reports/[id]/route.ts       # GET · PATCH · DELETE a report
│       ├── reports/[id]/biomarkers/route.ts  # POST add a biomarker
│       ├── biomarkers/[id]/route.ts    # PATCH · DELETE a biomarker
│       └── biomarkers/history/route.ts # GET — time series for a biomarker name
├── components/
│   ├── ui/                     # shadcn/ui primitives
│   ├── site-header.tsx         # Top navigation
│   ├── disclaimer-banner.tsx   # Medical disclaimer
│   ├── upload-dropzone.tsx     # Drag & drop upload with progress
│   ├── report-card.tsx         # Dashboard report card
│   ├── report-detail.tsx       # Orchestrates the report page (tabs + state + mutations)
│   ├── summary-cards.tsx       # Stat cards
│   ├── biomarker-table.tsx     # Searchable/filterable results table
│   ├── biomarker-dialog.tsx    # Add/edit biomarker form dialog
│   ├── trend-viewer.tsx        # Recharts trend chart
│   ├── analysis-panel.tsx      # Analysis + action plan view
│   └── status-badge.tsx        # Coloured status pill
└── lib/
    ├── prisma.ts               # PrismaClient singleton (better-sqlite3 adapter)
    ├── types.ts                # Domain enums + Zod schemas (extraction & analysis contracts)
    ├── llm.ts                  # Local LLM client (fetch), structured output + JSON repair
    ├── extract.ts              # File → text/image extraction
    ├── ai.ts                   # High-level parseReport() / analyzeReport()
    ├── queries.ts              # Shared DB reads (reports, history, trendable names)
    ├── api.ts                  # JSON responses, error mapping, analysis (de)serialization
    ├── biomarker-ui.ts         # Status colours, value/range formatting, range math
    ├── client-types.ts         # JSON-serializable shapes passed to client components
    └── utils.ts                # cn() classname helper

prisma/
├── schema.prisma               # Models
├── seed.ts                     # Sample data seeder (run via `npm run db:seed`)
└── migrations/                 # SQL migrations
```

---

## Data model

```prisma
model MedicalReport {
  id         String      @id @default(uuid())
  title      String
  category   String       // e.g. "General Blood Panel", "Allergy Test"
  testDate   DateTime
  rawText    String?      // extracted text (for reference)
  createdAt  DateTime     @default(now())
  biomarkers Biomarker[]
  analysis   Analysis?
}

model Biomarker {
  id          String  @id @default(uuid())
  reportId    String
  name        String
  value       Float?       // numeric result
  stringValue String?      // qualitative result ("Positive", "Reactive", …)
  unit        String?
  refMin      Float?
  refMax      Float?
  refText     String?      // non-numeric reference range
  category    String
  status      String       // OPTIMAL | NORMAL | LOW | HIGH | CRITICAL
}

model Analysis {
  id              String   @id @default(uuid())
  reportId        String   @unique
  summary         String
  supplementsJson String   // JSON array of supplement recommendations
  dosJson         String   // JSON array of "what to start doing"
  dontsJson       String   // JSON array of "what to avoid"
  systemsJson     String?  // JSON array of physiological-system breakdowns
  createdAt       DateTime @default(now())
}
```

Deleting a report cascades to its biomarkers and analysis.

---

## API reference

All routes return JSON. Errors use `{ "error": "message" }` with an appropriate status
(400 bad request, 404 not found, 422 validation, 502 local‑LLM unreachable).

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/upload` | `multipart/form-data`: `file` (required), `category?`, `testDate?`. Extracts + parses + persists a report. |
| `POST` | `/api/analyze` | `{ "reportId": "…" }` — generates & stores the analysis. |
| `GET` | `/api/reports` | List all reports with summary counts. |
| `POST` | `/api/reports` | Create a report manually (optionally with biomarkers). |
| `GET` | `/api/reports/:id` | Full report incl. biomarkers + analysis. |
| `PATCH` | `/api/reports/:id` | Edit report metadata (title/category/testDate). |
| `DELETE` | `/api/reports/:id` | Delete a report (cascades). |
| `POST` | `/api/reports/:id/biomarkers` | Add a biomarker to a report. |
| `PATCH` | `/api/biomarkers/:id` | Edit a biomarker. |
| `DELETE` | `/api/biomarkers/:id` | Delete a biomarker. |
| `GET` | `/api/biomarkers/history?name=…` | Time series for a biomarker across all reports. |

---

## The local LLM integration

The AI layer is intentionally **SDK‑free** — it's just `fetch` against an OpenAI‑compatible
`/v1/chat/completions` endpoint (`src/lib/llm.ts`):

- **Structured output** — the Zod schema is converted to JSON Schema, sent as
  `response_format: json_schema` (constrained decoding in Ollama / LM Studio / llama.cpp) and
  also included in the prompt. Servers that reject `response_format` fall back to prompt-only JSON.
- **Context-aware chunking** — long report text is split on line boundaries into chunks sized
  for `LLM_CONTEXT_TOKENS`; per-chunk results are merged and de-duplicated. A call that hits
  `finish_reason: "length"` or fills the window raises a clear error rather than storing partial data.
- **Status is computed, not guessed** — `src/lib/biomarker-status.ts` derives LOW / HIGH /
  NORMAL from the value and reference range for every write (upload, add, edit). The model's
  or user's status is only kept where arithmetic can't decide (qualitative results, OPTIMAL vs
  NORMAL, an explicit CRITICAL when out of range).
- **One-sided and qualitative ranges** — `rangeFromText()` turns "<200", "> 40", "≤ 50", "<1,0"
  into numeric bounds (models store these inconsistently), and a text result against a
  "Negative"/"Non-reactive" reference is NORMAL only when it is itself negative.
- **Unit-aware trends** — stored values stay exactly as printed; the trend view converts every
  point to the series' most common unit (mg/dL ↔ mmol/L, g/dL ↔ g/L, G/L ↔ ×10⁹/L…, see
  `src/lib/biomarker-units.ts`). Points with an unknown conversion are left out of the chart.
- **Cross-lab trend matching** — the model also returns a `standardName` (English name, even for
  German/French/Macedonian reports); `src/lib/biomarker-names.ts` maps it and the printed name
  through an alias table to one canonical name, so "S-25-OH-Vitamin D3" and "Vitamin D (25-OH)"
  share a trend line.
- **Robust parsing** — `extractJson()` strips ```` ```json ```` fences and prose and scans for
  the first balanced JSON object/array, so slightly chatty models still work.
- **Self‑repair** — if the first response fails Zod validation, the exact errors are fed back
  to the model for one corrective retry.
- **Vision** — image uploads are sent as base64 `image_url` content to `LLM_VISION_MODEL`.
- **Clear failures** — if the endpoint is unreachable, callers get a friendly 502 telling them
  to start Ollama, rather than an opaque crash.

Because it only speaks the OpenAI‑compatible protocol, you can swap Ollama for any local
server without code changes.

---

## npm scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the dev server (http://localhost:3000) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run db:seed` | Seed sample reports, biomarkers, and an analysis |
| `npm run db:reset` | Drop, re‑migrate, and re‑seed the database |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |

---

## Troubleshooting

**"Could not reach the local LLM … Is Ollama running?"**
Start the model server with `ollama serve`, and make sure you've pulled the model
(`ollama pull qwen2.5`). Confirm `LLM_BASE_URL` points at it and includes `/v1`.

**Upload says it couldn't read text from a PDF.**
The PDF is probably a scanned image with no text layer. Re‑export/upload it as a **PNG or
JPG** so it goes through the vision model (requires `LLM_VISION_MODEL` pulled).

**Extraction/analysis returns odd or empty results.**
Small local models vary in quality. Try a stronger model (e.g. `ollama pull llama3.1` and set
`LLM_MODEL=llama3.1`). You can always fix individual rows with the edit/add controls.

**Database is in a weird state / want a clean slate.**
`npm run db:reset` drops, re‑migrates, and re‑seeds. The database file is `dev.db` in the
project root (git‑ignored).

**Port 3000 is busy.**
Next.js automatically uses the next free port; check the terminal for the actual URL.

---

## Privacy & safety

- **Local‑first:** all reports and biomarkers are stored in a local SQLite file (`dev.db`).
- **No third‑party AI:** extraction and analysis run against a model on your own machine.
- **Informational only:** VitalPulse is not a medical device and does not diagnose or treat.
  See the disclaimer at the top — always consult a qualified healthcare provider.
