"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Upload, FileText, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { REPORT_CATEGORIES } from "@/lib/types";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.csv";

export function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [testDate, setTestDate] = useState<string>("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<string>("");

  const onFiles = useCallback((files: FileList | null) => {
    const f = files?.[0];
    if (f) setFile(f);
  }, []);

  async function submit() {
    if (!file || busy) return;
    setBusy(true);
    setProgress(8);
    setPhase("Uploading document…");

    // Simulated progress while the server extracts + runs the local LLM.
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p < 35) return p + 4;
        if (p < 88) {
          setPhase("Extracting biomarkers with the local model…");
          return p + 2;
        }
        return p;
      });
    }, 400);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", category);
      if (testDate) fd.append("testDate", testDate);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Upload failed.");

      setProgress(100);
      setPhase("Done");
      toast.success(
        `Extracted ${data.report.biomarkers.length} biomarkers from “${data.report.title}”.`,
      );
      router.push(`/reports/${data.report.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
      setProgress(0);
      setPhase("");
      setBusy(false);
    } finally {
      clearInterval(timer);
    }
  }

  return (
    <div className="space-y-5">
      {/* Drop area. The chosen file is shown OUTSIDE it, so the remove button
          is never a control nested inside another control. */}
      <div
        role="button"
        tabIndex={busy ? -1 : 0}
        aria-disabled={busy}
        aria-label={file ? `Replace ${file.name}` : "Choose a lab report to upload"}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!busy) onFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-dashed bg-background px-6 py-9 text-center transition-colors duration-150",
          dragging ? "border-primary bg-brand-tint" : "border-control hover:bg-white",
          busy && "pointer-events-none opacity-60",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        <Upload aria-hidden="true" className="mb-1 size-7 text-primary" strokeWidth={1.6} />
        <p className="font-semibold">
          {file ? "Ready to analyze" : "Drag & drop a lab report, or click to browse"}
        </p>
        <p className="text-[0.9375rem] text-muted-foreground">
          Supports PDF, PNG, JPG, and CSV (max 15 MB)
        </p>
      </div>

      {file && (
        <div className="flex items-center gap-3 rounded-md border border-border bg-background py-1 pr-1 pl-4">
          <FileText aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate font-semibold">{file.name}</span>
          {!busy && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${file.name}`}
              onClick={() => setFile(null)}
            >
              <X />
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="doc-type">Document type</Label>
          <Select value={category} onValueChange={setCategory} disabled={busy}>
            <SelectTrigger id="doc-type" className="w-full">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {REPORT_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="test-date">Test date (optional)</Label>
          <Input
            id="test-date"
            type="date"
            className="num"
            value={testDate}
            onChange={(e) => setTestDate(e.target.value)}
            disabled={busy}
          />
        </div>
      </div>

      {busy && (
        <div className="space-y-2">
          <Progress value={progress} aria-label="Upload progress" />
          <p role="status" className="flex items-center gap-2 text-[0.9375rem] text-ink-2">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            {phase}
          </p>
        </div>
      )}

      <Button onClick={submit} disabled={!file || busy} size="lg" className="w-full">
        {busy ? "Analyzing…" : "Upload & Analyze"}
      </Button>
    </div>
  );
}
