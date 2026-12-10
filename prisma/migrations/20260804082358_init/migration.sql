-- CreateTable
CREATE TABLE "MedicalReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "testDate" DATETIME NOT NULL,
    "rawText" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Biomarker" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "value" REAL,
    "stringValue" TEXT,
    "unit" TEXT,
    "refMin" REAL,
    "refMax" REAL,
    "refText" TEXT,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    CONSTRAINT "Biomarker_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "MedicalReport" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Analysis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "supplementsJson" TEXT NOT NULL,
    "dosJson" TEXT NOT NULL,
    "dontsJson" TEXT NOT NULL,
    "systemsJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Analysis_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "MedicalReport" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "MedicalReport_testDate_idx" ON "MedicalReport"("testDate");

-- CreateIndex
CREATE INDEX "MedicalReport_category_idx" ON "MedicalReport"("category");

-- CreateIndex
CREATE INDEX "Biomarker_reportId_idx" ON "Biomarker"("reportId");

-- CreateIndex
CREATE INDEX "Biomarker_name_idx" ON "Biomarker"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Analysis_reportId_key" ON "Analysis"("reportId");
