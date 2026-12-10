import { UploadDropzone } from "@/components/upload-dropzone";
import { ReportCard } from "@/components/report-card";
import { DisclaimerBanner } from "@/components/disclaimer-banner";
import { listReports } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const reports = await listReports();

  return (
    <div>
      <section className="flex flex-wrap items-start gap-x-16 gap-y-12">
        <div className="max-w-[560px] min-w-0 flex-[1_1_420px] pt-2">
          <h1 className="text-[2.5rem] leading-[1.1] sm:text-display">
            Understand your labs,{" "}
            <em className="text-primary italic">at a glance.</em>
          </h1>
          <p className="mt-6 max-w-prose text-read text-ink-2">
            Upload a blood panel, allergy test, or hormone report. VitalPulse
            extracts your biomarkers, tracks them over time, and turns them into
            clear insights, supplement suggestions, and simple do&apos;s &amp;
            don&apos;ts.
          </p>
          <ul className="mt-7 space-y-2.5 text-[1.0625rem]">
            {[
              "Automatic biomarker extraction from PDF, image, or CSV",
              "Historical trends against reference ranges",
              "Personalized, non-alarmist action plan",
            ].map((item) => (
              <li key={item} className="flex items-baseline gap-3">
                <span aria-hidden="true" className="text-primary">
                  —
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <section
          aria-labelledby="upload-heading"
          className="min-w-0 flex-[1_1_400px] rounded-lg border border-border bg-stone p-6 sm:p-8"
        >
          <h2 id="upload-heading" className="text-h3 sm:text-[1.625rem]">
            Upload a lab report
          </h2>
          <p className="mt-1.5 text-ink-2">
            Your data stays local — parsing runs on your own machine.
          </p>
          <div className="mt-6">
            <UploadDropzone />
          </div>
        </section>
      </section>

      <DisclaimerBanner className="mt-16 mb-0 max-w-[760px]" />

      <section aria-labelledby="reports-heading" className="mt-20">
        <div className="flex items-baseline justify-between gap-4 border-b border-foreground pb-3">
          <h2 id="reports-heading" className="text-[2.125rem] leading-tight">
            Your reports
          </h2>
          {reports.length > 0 && (
            <span className="num text-muted-foreground">
              {reports.length} {reports.length === 1 ? "report" : "reports"}
            </span>
          )}
        </div>

        {reports.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-heading text-h3">No reports yet</p>
            <p className="mt-2 text-ink-2">
              Upload your first lab report to get started.
            </p>
          </div>
        ) : (
          <ul>
            {reports.map((r) => (
              <li key={r.id} className="border-b border-border">
                <ReportCard report={r} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
