"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DisclaimerBanner } from "@/components/disclaimer-banner";
import { cn } from "@/lib/utils";
import { systemStatus } from "@/lib/biomarker-ui";
import type { ClientAnalysis } from "@/lib/client-types";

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
      <div className="max-w-[68ch] border-y border-border py-12">
        <h2 className="text-h2">Generate your health analysis</h2>
        <p className="mt-3 text-read text-ink-2">
          Get a plain-language summary, a system-by-system breakdown, supplement
          suggestions, and tailored do&apos;s &amp; don&apos;ts — generated locally
          from your biomarkers.
        </p>
        <Button onClick={generate} disabled={loading} size="lg" className="mt-6">
          {loading && <Loader2 aria-hidden="true" className="animate-spin" />}
          {loading ? "Analyzing your biomarkers…" : "Generate analysis"}
        </Button>
      </div>
    );
  }

  return (
    <article className="max-w-[68ch]">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="text-h2">Executive summary</h2>
        <Button variant="outline" onClick={generate} disabled={loading}>
          {loading ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <RefreshCw aria-hidden="true" />
          )}
          Regenerate
        </Button>
      </div>
      <p className="mt-4 text-read">{analysis.summary}</p>

      {/* TODO(content): calm "when to seek care" guidance for urgent symptoms or
          critical results belongs here — wording must come from the owner. */}

      {analysis.systems.length > 0 && (
        <section aria-labelledby="systems-heading" className="mt-14">
          <h2 id="systems-heading" className="text-h2">
            System breakdown
          </h2>
          <dl className="mt-2">
            {analysis.systems.map((s, i) => {
              const st = systemStatus(s.status);
              return (
                <div key={i} className="border-b border-border py-5">
                  <dt className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[1.125rem] font-semibold">
                    {s.name}
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-[0.9375rem] font-semibold",
                        st.className,
                      )}
                    >
                      {st.label}
                    </span>
                  </dt>
                  <dd className="mt-1.5 text-[1.0625rem] leading-relaxed text-ink-2">
                    {s.detail}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      <section
        aria-labelledby={analysis.supplements.length > 0 ? "supplements-heading" : undefined}
        aria-label={analysis.supplements.length > 0 ? undefined : "Disclaimer"}
        className="mt-14"
      >
        {analysis.supplements.length > 0 && (
          <h2 id="supplements-heading" className="text-h2">
            Supplement suggestions
          </h2>
        )}
        {/* The disclaimer sits right where advice starts, unburied. */}
        <DisclaimerBanner className="mt-4 mb-2" />
        {analysis.supplements.map((s, i) => (
          <div key={i} className="border-b border-border py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="text-[1.1875rem] font-semibold">{s.name}</span>
              <span className="num font-semibold text-primary">{s.dosage}</span>
            </div>
            <p className="num mt-1.5 text-[1.0625rem] leading-relaxed text-ink-2">
              {s.rationale}
            </p>
            {s.precaution && (
              <p className="mt-2">
                <strong className="font-semibold">Precaution:</strong>{" "}
                <span className="text-ink-2">{s.precaution}</span>
              </p>
            )}
          </div>
        ))}
      </section>

      <div className="mt-14 grid gap-12">
        <section aria-labelledby="dos-heading">
          <h2 id="dos-heading" className="text-[1.625rem]">
            What to start doing
          </h2>
          <ul className="mt-3">
            {analysis.dos.map((d, i) => (
              <li key={i} className="flex gap-3 border-b border-border py-3 leading-relaxed">
                <span aria-hidden="true" className="font-semibold text-ok">
                  +
                </span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="donts-heading">
          <h2 id="donts-heading" className="text-[1.625rem]">
            What to avoid
          </h2>
          <ul className="mt-3">
            {analysis.donts.map((d, i) => (
              <li key={i} className="flex gap-3 border-b border-border py-3 leading-relaxed">
                <span aria-hidden="true" className="font-semibold text-bad">
                  −
                </span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
