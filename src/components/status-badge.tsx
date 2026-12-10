import { cn } from "@/lib/utils";
import { statusBadgeClass, statusDotClass } from "@/lib/biomarker-ui";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        statusBadgeClass(status),
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", statusDotClass(status))} />
      {status}
    </span>
  );
}
