import { Info } from "lucide-react";

/**
 * Medical disclaimer. Calm and legible, never styled like a cookie banner
 * (DESIGN.md › Content rules). Copy unchanged.
 */
export function DisclaimerBanner({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Medical disclaimer"
      className={`mb-12 flex gap-3.5 rounded-lg border border-border bg-stone px-5 py-4 text-ink-2 ${className ?? ""}`}
    >
      <Info aria-hidden="true" className="mt-1 size-5 shrink-0 text-muted-foreground" />
      <p className="max-w-prose">
        <strong className="font-semibold text-foreground">Disclaimer:</strong> VitalPulse
        provides informational insights based on uploaded lab data and AI analysis. It does
        not replace professional medical advice, diagnosis, or treatment. Always consult a
        qualified healthcare provider before making major medical, dietary, or supplement
        decisions.
      </p>
    </aside>
  );
}
