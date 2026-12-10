import { FlaskConical, ShieldCheck, AlertTriangle, Layers } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { isFlagged } from "@/lib/biomarker-ui";
import type { ClientBiomarker } from "@/lib/client-types";

export function SummaryCards({ biomarkers }: { biomarkers: ClientBiomarker[] }) {
  const total = biomarkers.length;
  const flagged = biomarkers.filter((b) => isFlagged(b.status)).length;
  const optimal = biomarkers.filter(
    (b) => b.status === "OPTIMAL" || b.status === "NORMAL",
  ).length;
  const categories = new Set(biomarkers.map((b) => b.category)).size;

  const stats = [
    { label: "Biomarkers", value: total, icon: FlaskConical, tone: "text-primary" },
    {
      label: "In range",
      value: optimal,
      icon: ShieldCheck,
      tone: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Flagged",
      value: flagged,
      icon: AlertTriangle,
      tone:
        flagged > 0
          ? "text-amber-600 dark:text-amber-400"
          : "text-muted-foreground",
    },
    { label: "Categories", value: categories, icon: Layers, tone: "text-primary" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <Card key={s.label} className="gap-2 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {s.label}
            </span>
            <s.icon className={cn("size-4", s.tone)} />
          </div>
          <span className="text-2xl font-semibold tabular-nums">{s.value}</span>
        </Card>
      ))}
    </div>
  );
}
