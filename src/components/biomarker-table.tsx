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
import { formatNumber, formatRange, rangeMeter } from "@/lib/biomarker-ui";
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

  const actions = (b: ClientBiomarker) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions for ${b.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(b)}>
          <Pencil className="size-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => onDelete(b)}>
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="biomarker-search" className="sr-only">
            Search biomarkers
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="biomarker-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search biomarkers…"
            className="pl-10"
          />
        </div>
        <Button variant="outline" onClick={onAdd} className="shrink-0 border-primary text-primary">
          <Plus aria-hidden="true" />
          Add biomarker
        </Button>
      </div>

      <div role="group" aria-label="Filter by category" className="mt-4 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={activeCat === c}
            onClick={() => setActiveCat(c)}
            className={cn(
              "min-h-11 rounded-full border px-4 text-[0.9375rem] transition-colors duration-150",
              activeCat === c
                ? "border-foreground bg-foreground text-background"
                : "border-[#cfc8bb] text-foreground hover:bg-stone",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <p role="status" className="sr-only">
        {filtered.length} of {biomarkers.length} biomarkers shown
      </p>

      {filtered.length === 0 ? (
        <p className="mt-6 border-y border-border py-10 text-center text-ink-2">
          No biomarkers match your filters.
        </p>
      ) : (
        <>
          {/* Phones: one stacked entry per biomarker. */}
          <ul className="mt-6 border-t border-foreground md:hidden">
            {filtered.map((b) => (
              <li key={b.id} className="flex gap-3 border-b border-border py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-meta text-muted-foreground">{b.category}</p>
                  <p className="num mt-2 text-[1.0625rem]">
                    <Value b={b} />
                  </p>
                  <p className="num text-[0.9375rem] text-ink-2">Reference {formatRange(b)}</p>
                  <StatusBadge status={b.status} className="mt-2.5" />
                </div>
                <div className="shrink-0">{actions(b)}</div>
              </li>
            ))}
          </ul>

          {/* Tablet and up: the table. */}
          <div className="mt-6 hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Biomarker</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="hidden w-[170px] lg:table-cell">Position</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-14">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => {
                  const meter = rangeMeter(b);
                  return (
                    <TableRow key={b.id}>
                      <TableCell className="whitespace-normal">
                        <span className="block font-semibold">{b.name}</span>
                        <span className="block text-meta text-muted-foreground">{b.category}</span>
                      </TableCell>
                      <TableCell className="text-[1.0625rem]">
                        <Value b={b} />
                      </TableCell>
                      <TableCell className="text-ink-2">{formatRange(b)}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {meter === null ? (
                          <span className="text-muted-foreground" aria-hidden="true">
                            —
                          </span>
                        ) : (
                          <div aria-hidden="true" className="relative h-1.5 w-full rounded-full bg-hairline">
                            <div
                              className="absolute inset-y-0 rounded-full bg-[#9dc0b8]"
                              style={{ left: `${meter.bandLeft}%`, width: `${meter.bandWidth}%` }}
                            />
                            <div
                              className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground"
                              style={{ left: `${meter.dot}%` }}
                            />
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={b.status} />
                      </TableCell>
                      <TableCell className="py-1.5">{actions(b)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

/** Value with its unit set quieter, or the qualitative result. */
function Value({ b }: { b: ClientBiomarker }) {
  if (b.value == null) return <strong className="font-semibold">{b.stringValue ?? "—"}</strong>;
  return (
    <>
      <strong className="font-semibold">{formatNumber(b.value)}</strong>
      {b.unit && <span className="text-[0.9375rem] text-muted-foreground"> {b.unit}</span>}
    </>
  );
}
