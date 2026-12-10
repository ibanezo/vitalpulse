"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  Loader2,
  Pill,
  Check,
  X,
  RefreshCw,
  Stethoscope,
  HeartPulse,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ClientAnalysis } from "@/lib/client-types";

const SYSTEM_TONE: Record<string, string> = {
  OPTIMAL: "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  GOOD: "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  ATTENTION: "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10",
  CONCERN: "text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10",
};

export function AnalysisPanel({
  reportId,
  analysis,
  onGenerated,
}: {
  reportId: string;
  analysis: ClientAnalysis | null;
  onGenerated: (a: ClientAnalysis) => void;
}) {
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Analysis failed.");
      onGenerated(data.analysis as ClientAnalysis);
      toast.success("Analysis ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  if (!analysis) {
    return (
      <Card className="flex flex-col items-center gap-4 border-dashed py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Sparkles className="size-6" />
        </span>
        <div>
          <p className="font-medium">Generate your health analysis</p>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Get a plain-language summary, a system-by-system breakdown, supplement
            suggestions, and tailored do&apos;s &amp; don&apos;ts — generated locally
            from your biomarkers.
          </p>
        </div>
        <Button onClick={generate} disabled={loading}>
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          {loading ? "Analyzing your biomarkers…" : "Generate analysis"}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={generate} disabled={loading}>
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          Regenerate
        </Button>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Stethoscope className="size-4 text-primary" />
            Executive summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {analysis.summary}
          </p>
        </CardContent>
      </Card>

      {/* Systems */}
      {analysis.systems.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <HeartPulse className="size-4 text-primary" />
            System breakdown
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {analysis.systems.map((s, i) => (
              <Card key={i} className="gap-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{s.name}</span>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      SYSTEM_TONE[s.status] ?? "border-border bg-muted",
                    )}
                  >
                    {s.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{s.detail}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Supplements */}
      {analysis.supplements.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Pill className="size-4 text-primary" />
            Supplement suggestions
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {analysis.supplements.map((s, i) => (
              <Card key={i} className="gap-2 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-xs font-medium text-primary">{s.dosage}</span>
                </div>
                <p className="text-sm text-muted-foreground">{s.rationale}</p>
                {s.precaution && (
                  <p className="mt-1 rounded-md bg-amber-500/10 px-2 py-1 text-xs text-amber-700 dark:text-amber-300">
                    ⚠ {s.precaution}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Do's & Don'ts */}
      <div className="grid gap-3 md:grid-cols-2">
        <Card className="gap-3 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            <Check className="size-4" />
            What to start doing
          </h3>
          <ul className="space-y-2">
            {analysis.dos.map((d, i) => (
              <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                {d}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="gap-3 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-400">
            <X className="size-4" />
            What to avoid
          </h3>
          <ul className="space-y-2">
            {analysis.donts.map((d, i) => (
              <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                <X className="mt-0.5 size-4 shrink-0 text-rose-500" />
                {d}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
