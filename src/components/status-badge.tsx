import { cn } from "@/lib/utils";
import { statusBadgeClass, statusLabel } from "@/lib/biomarker-ui";

/** Status as a text label (+ direction symbol), never colour alone. */
export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const { label, symbol } = statusLabel(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.9375rem] font-semibold whitespace-nowrap",
        statusBadgeClass(status),
        className,
      )}
    >
      {label}
      {symbol && <span aria-hidden="true">{symbol}</span>}
    </span>
  );
}
