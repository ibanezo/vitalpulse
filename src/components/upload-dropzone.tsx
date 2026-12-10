"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UploadCloud, FileText, X, Loader2 } from "lucide-react";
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
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !busy)
            inputRef.current?.click();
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
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/40",
          busy && "pointer-events-none opacity-70",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        {file ? (
          <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
            <FileText className="size-4 text-primary" />
            <span className="max-w-[240px] truncate font-medium">{file.name}</span>
            {!busy && (
              <button
                type="button"
                aria-label="Remove file"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        ) : (
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UploadCloud className="size-6" />
          </span>
        )}
        <div className="space-y-1">
          <p className="text-sm font-medium">
            {file ? "Ready to analyze" : "Drag & drop a lab report, or click to browse"}
          </p>
          <p className="text-xs text-muted-foreground">
            Supports PDF, PNG, JPG, and CSV (max 15 MB)
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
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
        <div className="space-y-1.5">
          <Label htmlFor="test-date">Test date (optional)</Label>
          <Input
            id="test-date"
            type="date"
            value={testDate}
            onChange={(e) => setTestDate(e.target.value)}
            disabled={busy}
          />
        </div>
      </div>

      {busy && (
        <div className="space-y-2">
          <Progress value={progress} />
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            {phase}
          </p>
        </div>
      )}

      <Button onClick={submit} disabled={!file || busy} className="w-full">
        {busy ? "Analyzing…" : "Upload & Analyze"}
      </Button>
    </div>
  );
}
