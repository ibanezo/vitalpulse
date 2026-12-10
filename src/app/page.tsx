import { FileHeart, Upload } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UploadDropzone } from "@/components/upload-dropzone";
import { ReportCard } from "@/components/report-card";
import { listReports } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const reports = await listReports();

  return (
    <div className="space-y-10">
      <section className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4 lg:pt-6">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Understand your labs,{" "}
            <span className="text-primary">at a glance.</span>
          </h1>
          <p className="text-muted-foreground">
            Upload a blood panel, allergy test, or hormone report. VitalPulse
            extracts your biomarkers, tracks them over time, and turns them into
            clear insights, supplement suggestions, and simple do&apos;s &amp;
            don&apos;ts.
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Automatic biomarker extraction from PDF, image, or CSV
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Historical trends against reference ranges
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Personalized, non-alarmist action plan
            </li>
          </ul>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="size-5 text-primary" />
              Upload a lab report
            </CardTitle>
            <CardDescription>
              Your data stays local — parsing runs on your own machine.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UploadDropzone />
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Your reports</h2>
          {reports.length > 0 && (
            <span className="text-sm text-muted-foreground">
              {reports.length} {reports.length === 1 ? "report" : "reports"}
            </span>
          )}
        </div>

        {reports.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 border-dashed py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <FileHeart className="size-6" />
            </span>
            <div>
              <p className="font-medium">No reports yet</p>
              <p className="text-sm text-muted-foreground">
                Upload your first lab report to get started.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reports.map((r) => (
              <ReportCard key={r.id} report={r} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
