import Link from "next/link";
import { format } from "date-fns";
import type { ReportSummary } from "@/lib/queries";

/**
 * One report as a row in the dashboard list (DESIGN.md: lists, not card grids).
 * Status is written out ("3 outside range"), never colour alone.
 */
export function ReportCard({ report }: { report: ReportSummary }) {
  const flagged = report.flaggedCount;

  return (
    <Link
      href={`/reports/${report.id}`}
      className="group flex min-h-11 flex-wrap items-baseline gap-x-8 gap-y-1.5 px-2 py-5 text-foreground no-underline transition-colors duration-150 hover:bg-stone"
    >
      <span className="num w-[7.5rem] shrink-0 text-[0.9375rem] text-muted-foreground">
        {format(new Date(report.testDate), "d MMM yyyy")}
      </span>

      <span className="min-w-0 flex-[1_1_280px]">
        <span className="block font-heading text-[1.375rem] leading-snug group-hover:underline group-hover:decoration-1">
          {report.title}
        </span>
        <span className="mt-0.5 block text-[0.9375rem] text-muted-foreground">
          {report.category}
        </span>
      </span>

      <span className="num w-[7rem] shrink-0 text-[0.9375rem] text-ink-2">
        {report.biomarkerCount} markers
      </span>

      <span
        className={`num w-[10rem] shrink-0 text-[0.9375rem] ${flagged > 0 ? "text-warn" : "text-ok"}`}
      >
        {flagged > 0 ? `${flagged} outside range` : "All in range"}
      </span>

      <span className="w-[5.5rem] shrink-0 text-[0.9375rem] text-ok">
        {report.hasAnalysis ? "Analyzed" : ""}
      </span>
    </Link>
  );
}
