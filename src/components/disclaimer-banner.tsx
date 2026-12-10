import { ShieldAlert } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div className="border-b border-amber-500/25 bg-amber-500/10">
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
        <p>
          <span className="font-semibold">Disclaimer:</span> VitalPulse provides
          informational insights based on uploaded lab data and AI analysis. It does
          not replace professional medical advice, diagnosis, or treatment. Always
          consult a qualified healthcare provider before making major medical,
          dietary, or supplement decisions.
        </p>
      </div>
    </div>
  );
}
