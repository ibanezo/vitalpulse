"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  Trash2,
  TableProperties,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">{report.title}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <Badge variant="secondary">{report.category}</Badge>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4" />
                {format(new Date(report.testDate), "d MMMM yyyy")}
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={deleteReport}
            className="text-rose-600 hover:text-rose-700 dark:text-rose-400"
          >
            <Trash2 className="size-4" />
            Delete report
          </Button>
        </div>
      </div>

      <SummaryCards biomarkers={biomarkers} />

      <Tabs defaultValue="results">
        <TabsList>
          <TabsTrigger value="results">
            <TableProperties className="size-4" />
            Results
          </TabsTrigger>
          <TabsTrigger value="trends">
            <TrendingUp className="size-4" />
            Trends
          </TabsTrigger>
          <TabsTrigger value="analysis">
            <Sparkles className="size-4" />
            Analysis &amp; Plan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="mt-6">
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

        <TabsContent value="trends" className="mt-6">
          <TrendViewer names={trendableNames} defaultName={defaultTrend} />
        </TabsContent>

        <TabsContent value="analysis" className="mt-6">
          <AnalysisPanel
            reportId={report.id}
            analysis={analysis}
            onGenerated={setAnalysis}
          />
        </TabsContent>
      </Tabs>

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
  const { id: _id, reportId: _reportId, ...draft } = b;
  return draft;
}
