"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BIOMARKER_CATEGORIES,
  BIOMARKER_STATUSES,
} from "@/lib/types";
import type { BiomarkerDraft } from "@/lib/client-types";

const EMPTY: BiomarkerDraft = {
  name: "",
  value: null,
  stringValue: null,
  unit: null,
  refMin: null,
  refMax: null,
  refText: null,
  category: BIOMARKER_CATEGORIES[0],
  status: "NORMAL",
};

export function BiomarkerDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: BiomarkerDraft | null;
  onSubmit: (draft: BiomarkerDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<BiomarkerDraft>(EMPTY);
  const [saving, setSaving] = useState(false);
  const isEdit = initial !== null;

  useEffect(() => {
    if (open) setDraft(initial ?? EMPTY);
  }, [open, initial]);

  function num(v: string): number | null {
    if (v.trim() === "") return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  function str(v: string): string | null {
    return v.trim() === "" ? null : v;
  }

  async function save() {
    if (!draft.name.trim()) return;
    setSaving(true);
    try {
      await onSubmit(draft);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit biomarker" : "Add biomarker"}</DialogTitle>
          <DialogDescription>
            Correct any parsing discrepancies or add a missing measurement.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="bm-name">Name</Label>
            <Input
              id="bm-name"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="e.g. Vitamin D (25-OH)"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bm-value">Value (numeric)</Label>
              <Input
                id="bm-value"
                type="number"
                step="any"
                value={draft.value ?? ""}
                onChange={(e) => setDraft({ ...draft, value: num(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bm-unit">Unit</Label>
              <Input
                id="bm-unit"
                value={draft.unit ?? ""}
                onChange={(e) => setDraft({ ...draft, unit: str(e.target.value) })}
                placeholder="ng/mL"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bm-strval">Qualitative value (optional)</Label>
            <Input
              id="bm-strval"
              value={draft.stringValue ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, stringValue: str(e.target.value) })
              }
              placeholder="e.g. Positive / Reactive"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bm-min">Ref min</Label>
              <Input
                id="bm-min"
                type="number"
                step="any"
                value={draft.refMin ?? ""}
                onChange={(e) => setDraft({ ...draft, refMin: num(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bm-max">Ref max</Label>
              <Input
                id="bm-max"
                type="number"
                step="any"
                value={draft.refMax ?? ""}
                onChange={(e) => setDraft({ ...draft, refMax: num(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bm-reftext">Ref text</Label>
              <Input
                id="bm-reftext"
                value={draft.refText ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, refText: str(e.target.value) })
                }
                placeholder="Negative"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={draft.category}
                onValueChange={(v) => setDraft({ ...draft, category: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BIOMARKER_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={draft.status}
                onValueChange={(v) => setDraft({ ...draft, status: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BIOMARKER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || !draft.name.trim()}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {isEdit ? "Save changes" : "Add biomarker"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
