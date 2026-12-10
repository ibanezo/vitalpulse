"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { LineChart as LineChartIcon, Loader2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { HistoryPoint } from "@/lib/queries";

export function TrendViewer({
  names,
  defaultName,
}: {
  names: string[];
  defaultName?: string;
}) {
  const [selected, setSelected] = useState<string>(defaultName ?? names[0] ?? "");
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setLoading(true);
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
          value: h.value as number,
          status: h.status,
        })),
    [history],
  );

  const unit = history.find((h) => h.unit)?.unit ?? "";
  const band = history.find((h) => h.refMin != null || h.refMax != null);

  if (names.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-14 text-center text-sm text-muted-foreground">
        <LineChartIcon className="size-6" />
        <p>Trends appear once a biomarker is measured in more than one report.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger className="w-full sm:max-w-xs">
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
        {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      {data.length === 0 ? (
        <div className="rounded-lg border border-dashed py-14 text-center text-sm text-muted-foreground">
          Not enough numeric data points to plot.
        </div>
      ) : (
        <div className="rounded-lg border p-4">
          <div className="mb-3 text-sm">
            <span className="font-medium">{selected}</span>
            {unit && <span className="text-muted-foreground"> ({unit})</span>}
            {band && (
              <span className="ml-2 text-xs text-muted-foreground">
                reference {band.refMin ?? "…"}–{band.refMax ?? "…"}
              </span>
            )}
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              {band && band.refMin != null && band.refMax != null && (
                <ReferenceArea
                  y1={band.refMin}
                  y2={band.refMax}
                  fill="var(--chart-1)"
                  fillOpacity={0.1}
                  stroke="var(--chart-1)"
                  strokeOpacity={0.25}
                />
              )}
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={{ stroke: "var(--border)" }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.5rem",
                  fontSize: "0.8rem",
                  color: "var(--popover-foreground)",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--chart-2)"
                strokeWidth={2}
                dot={{ r: 4, fill: "var(--chart-2)" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
