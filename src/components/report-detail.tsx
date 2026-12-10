"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SummaryCards } from "@/components/summary-cards";
import { BiomarkerTable } from "@/components/biomarker-table";
import { BiomarkerDialog } from "@/components/biomarker-dialog";
import { TrendViewer } from "@/components/trend-viewer";
import { AnalysisPanel } from "@/components/analysis-panel";
import type {
  BiomarkerDraft,
  ClientAnalysis,
  ClientBiomarker,
  ClientReport,
} from "@/lib/client-types";

export function ReportDetail({
  report,
  trendableNames,
}: {
  report: ClientReport;
  trendableNames: string[];
}) {
  const router = useRouter();
  const [biomarkers, setBiomarkers] = useState<ClientBiomarker[]>(report.biomarkers);
  const [analysis, setAnalysis] = useState<ClientAnalysis | null>(report.analysis);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ClientBiomarker | null>(null);

  async function addBiomarker(draft: BiomarkerDraft) {
    const res = await fetch(`/api/reports/${report.id}/biomarkers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error ?? "Could not add biomarker.");
      throw new Error(data?.error);
    }
    setBiomarkers((prev) => [...prev, data.biomarker]);
    toast.success("Biomarker added.");
  }

  async function updateBiomarker(id: string, draft: BiomarkerDraft) {
    const res = await fetch(`/api/biomarkers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error ?? "Could not update biomarker.");
      throw new Error(data?.error);
    }
    setBiomarkers((prev) => prev.map((b) => (b.id === id ? data.biomarker : b)));
    toast.success("Biomarker updated.");
  }

  async function deleteBiomarker(b: ClientBiomarker) {
    if (!window.confirm(`Delete "${b.name}"?`)) return;
    const res = await fetch(`/api/biomarkers/${b.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete biomarker.");
      return;
    }
    setBiomarkers((prev) => prev.filter((x) => x.id !== b.id));
    toast.success("Biomarker deleted.");
  }

  async function deleteReport() {
    if (!window.confirm("Delete this entire report? This cannot be undone.")) return;
    const res = await fetch(`/api/reports/${report.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete report.");
      return;
    }
    toast.success("Report deleted.");
    router.push("/");
    router.refresh();
  }

  const defaultTrend =
    trendableNames.find((n) => biomarkers.some((b) => (b.trendName ?? b.name) === n)) ??
    trendableNames[0];

  return (
    <div>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 font-semibold text-ink-2 no-underline transition-colors duration-150 hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to dashboard
      </Link>

      <header className="mt-5">
        <h1 className="text-[2.25rem] leading-[1.1] sm:text-[2.75rem]">{report.title}</h1>
        <p className="num mt-2.5 text-[1.0625rem] text-ink-2">
          {report.category} · {format(new Date(report.testDate), "d MMMM yyyy")}
        </p>
      </header>

      <div className="mt-8">
        <SummaryCards biomarkers={biomarkers} />
      </div>

      <Tabs defaultValue="results" className="mt-10 gap-0">
        <TabsList aria-label="Report sections">
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="analysis">Analysis &amp; Plan</TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="mt-8">
          <BiomarkerTable
            biomarkers={biomarkers}
            onAdd={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            onEdit={(b) => {
              setEditing(b);
              setDialogOpen(true);
            }}
            onDelete={deleteBiomarker}
          />
        </TabsContent>

        <TabsContent value="trends" className="mt-8">
          <TrendViewer names={trendableNames} defaultName={defaultTrend} />
        </TabsContent>

        <TabsContent value="analysis" className="mt-10">
          <AnalysisPanel
            reportId={report.id}
            analysis={analysis}
            onGenerated={setAnalysis}
          />
        </TabsContent>
      </Tabs>

      {/* Destructive action kept apart from reading and primary actions. */}
      <section
        aria-label="Report management"
        className="mt-24 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"
      >
        <span className="text-[0.9375rem] text-muted-foreground">Report management</span>
        <Button variant="destructive" onClick={deleteReport}>
          <Trash2 aria-hidden="true" />
          Delete report
        </Button>
      </section>

      <BiomarkerDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing ? toDraft(editing) : null}
        onSubmit={(draft) =>
          editing ? updateBiomarker(editing.id, draft) : addBiomarker(draft)
        }
      />
    </div>
  );
}

function toDraft(b: ClientBiomarker): BiomarkerDraft {
  return {
    name: b.name,
    value: b.value,
    stringValue: b.stringValue,
    unit: b.unit,
    refMin: b.refMin,
    refMax: b.refMax,
    refText: b.refText,
    category: b.category,
    status: b.status,
  };
}
