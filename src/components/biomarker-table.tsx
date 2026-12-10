"use client";

import { useMemo, useState } from "react";
import { Search, Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";
import {
  formatValue,
  formatRange,
  rangePercent,
  statusDotClass,
} from "@/lib/biomarker-ui";
import type { ClientBiomarker } from "@/lib/client-types";

export function BiomarkerTable({
  biomarkers,
  onAdd,
  onEdit,
  onDelete,
}: {
  biomarkers: ClientBiomarker[];
  onAdd: () => void;
  onEdit: (b: ClientBiomarker) => void;
  onDelete: (b: ClientBiomarker) => void;
}) {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("All");

  const categories = useMemo(() => {
    const set = new Set(biomarkers.map((b) => b.category));
    return ["All", ...Array.from(set).sort()];
  }, [biomarkers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return biomarkers.filter((b) => {
      const matchesCat = activeCat === "All" || b.category === activeCat;
      const matchesQuery = !q || b.name.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [biomarkers, query, activeCat]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search biomarkers…"
            className="pl-8"
          />
        </div>
        <Button size="sm" onClick={onAdd} className="shrink-0">
          <Plus className="size-4" />
          Add biomarker
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActiveCat(c)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              activeCat === c
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Biomarker</TableHead>
              <TableHead>Value</TableHead>
              <TableHead className="hidden md:table-cell">Reference</TableHead>
              <TableHead className="hidden lg:table-cell w-[160px]">Range</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[52px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No biomarkers match your filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((b) => {
                const pct = rangePercent(b);
                return (
                  <TableRow key={b.id}>
                    <TableCell>
                      <div className="font-medium">{b.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {b.category}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium tabular-nums">
                      {formatValue(b)}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {formatRange(b)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {pct === null ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        <div className="relative h-1.5 w-full rounded-full bg-muted">
                          <div
                            className={cn(
                              "absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background",
                              statusDotClass(b.status),
                            )}
                            style={{ left: `${pct}%` }}
                          />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={b.status} />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Row actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onEdit(b)}>
                            <Pencil className="size-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onDelete(b)}
                          >
                            <Trash2 className="size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
