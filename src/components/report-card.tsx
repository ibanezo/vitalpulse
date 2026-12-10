import Link from "next/link";
import { format } from "date-fns";
import { CalendarDays, FlaskConical, AlertTriangle, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ReportSummary } from "@/lib/queries";

export function ReportCard({ report }: { report: ReportSummary }) {
  return (
    <Link href={`/reports/${report.id}`} className="group block">
      <Card className="h-full gap-3 p-5 transition-all group-hover:border-primary/40 group-hover:shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{report.title}</h3>
            <p className="text-xs text-muted-foreground">{report.category}</p>
          </div>
          {report.hasAnalysis && (
            <Badge
              variant="secondary"
              className="shrink-0 gap-1 border-primary/20 bg-primary/10 text-primary"
            >
              <Sparkles className="size-3" />
              Analyzed
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" />
            {format(new Date(report.testDate), "d MMM yyyy")}
          </span>
          <span className="flex items-center gap-1.5">
            <FlaskConical className="size-3.5" />
            {report.biomarkerCount} markers
          </span>
          {report.flaggedCount > 0 && (
            <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="size-3.5" />
              {report.flaggedCount} flagged
            </span>
          )}
        </div>
      </Card>
    </Link>
  );
}
