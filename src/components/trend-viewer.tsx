"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNumber } from "@/lib/biomarker-ui";
import type { HistoryPoint } from "@/lib/queries";

const TICK = { fontSize: 13, fill: "var(--ink-3)", fontVariantNumeric: "tabular-nums" } as const;

export function TrendViewer({
  names,
  defaultName,
}: {
  names: string[];
  defaultName?: string;
}) {
  const [selected, setSelected] = useState<string>(defaultName ?? names[0] ?? "");
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(Boolean(selected));

  // Show the spinner as soon as the selection changes (state adjusted during
  // render, not inside the effect — React's recommended pattern).
  const [loadingFor, setLoadingFor] = useState(selected);
  if (selected !== loadingFor) {
    setLoadingFor(selected);
    setLoading(Boolean(selected));
  }

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    fetch(`/api/biomarkers/history?name=${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setHistory(d.history ?? []);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const data = useMemo(
    () =>
      history
        .filter((h) => h.value != null)
        .map((h) => ({
          date: format(new Date(h.testDate), "d MMM ''yy"),
          fullDate: format(new Date(h.testDate), "d MMM yyyy"),
          value: h.value as number,
          status: h.status,
        })),
    [history],
  );

  const unit = history.find((h) => h.unit)?.unit ?? "";
  const band = history.find((h) => h.refMin != null || h.refMax != null);
  const latest = data.at(-1);
  const refText = band
    ? band.refMin != null && band.refMax != null
      ? `${formatNumber(band.refMin)}–${formatNumber(band.refMax)}`
      : band.refMax != null
        ? `below ${formatNumber(band.refMax)}`
        : `above ${formatNumber(band.refMin as number)}`
    : null;

  if (names.length === 0) {
    return (
      <p className="border-y border-border py-12 text-center text-ink-2">
        Trends appear once a biomarker is measured in more than one report.
      </p>
    );
  }

  return (
    <div className="max-w-[980px]">
      <div className="flex items-end gap-3">
        <div className="w-full space-y-2 sm:max-w-sm">
          <Label htmlFor="trend-select">Biomarker</Label>
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger id="trend-select" className="w-full">
              <SelectValue placeholder="Choose a biomarker" />
            </SelectTrigger>
            <SelectContent>
              {names.map((n) => (
                <SelectItem key={n} value={n}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {loading && (
          <Loader2
            aria-label="Loading trend"
            className="mb-3.5 size-5 animate-spin text-muted-foreground"
          />
        )}
      </div>

      {data.length === 0 ? (
        !loading && (
          <p className="mt-8 border-y border-border py-12 text-center text-ink-2">
            Not enough numeric data points to plot.
          </p>
        )
      ) : (
        <section aria-labelledby="trend-heading" className="mt-8">
          <h2 id="trend-heading" className="text-[1.875rem]">
            {selected}{" "}
            {unit && <span className="font-sans text-base text-muted-foreground">{unit}</span>}
          </h2>
          {/* Text equivalent of the chart, built only from the plotted points. */}
          {latest && (
            <p className="num mt-1 text-[1.0625rem] text-ink-2">
              Latest {formatNumber(latest.value)}
              {unit && ` ${unit}`} on {latest.fullDate}
              {refText && ` · reference ${refText}${unit ? ` ${unit}` : ""}`} · {data.length}{" "}
              {data.length === 1 ? "measurement" : "measurements"}
            </p>
          )}
          <div className="mt-6" aria-hidden="true">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: -4 }}>
                <CartesianGrid vertical={false} stroke="var(--hairline)" strokeDasharray="3 4" />
                {band && band.refMin != null && band.refMax != null && (
                  <ReferenceArea
                    y1={band.refMin}
                    y2={band.refMax}
                    fill="var(--brand-tint)"
                    fillOpacity={1}
                    stroke="none"
                    // Grow the axis to show the whole band; the default silently
                    // drops a band that reaches past the plotted values.
                    ifOverflow="extendDomain"
                  />
                )}
                <XAxis
                  dataKey="date"
                  tick={TICK}
                  tickLine={false}
                  axisLine={{ stroke: "#cfc8bb" }}
                />
                <YAxis tick={TICK} tickLine={false} axisLine={false} width={48} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--hairline)",
                    borderRadius: "6px",
                    fontSize: "0.9375rem",
                    color: "var(--ink)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                />
                <Line
                  type="linear"
                  dataKey="value"
                  stroke="var(--ink)"
                  strokeWidth={2}
                  dot={{ r: 4.5, fill: "var(--canvas)", stroke: "var(--ink)", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "var(--brand)", stroke: "var(--canvas)" }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
