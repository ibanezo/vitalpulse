import { isFlagged } from "@/lib/biomarker-ui";
import type { ClientBiomarker } from "@/lib/client-types";

/**
 * Report totals as one line of figures (DESIGN.md: hierarchy through type, not
 * boxes). Every number carries its own text label.
 */
export function SummaryCards({ biomarkers }: { biomarkers: ClientBiomarker[] }) {
  const total = biomarkers.length;
  const flagged = biomarkers.filter((b) => isFlagged(b.status)).length;
  const inRange = biomarkers.filter(
    (b) => b.status === "OPTIMAL" || b.status === "NORMAL",
  ).length;
  const categories = new Set(biomarkers.map((b) => b.category)).size;

  const stats = [
    { value: total, label: total === 1 ? "biomarker" : "biomarkers", tone: "text-foreground" },
    { value: inRange, label: "in range", tone: "text-ok" },
    {
      value: flagged,
      label: "outside range",
      tone: flagged > 0 ? "text-warn" : "text-foreground",
    },
    { value: categories, label: categories === 1 ? "category" : "categories", tone: "text-foreground" },
  ];

  return (
    <p className="num flex flex-wrap items-baseline gap-x-8 gap-y-2 text-[1.0625rem] text-ink-2">
      {stats.map((s) => (
        <span key={s.label}>
          <strong className={`font-heading text-[1.875rem] font-medium ${s.tone}`}>
            {s.value}
          </strong>{" "}
          {s.label}
        </span>
      ))}
    </p>
  );
}
