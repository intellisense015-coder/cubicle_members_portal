"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "brand";

export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: StatusTone;
}) {
  const toneClasses: Record<StatusTone, string> = {
    neutral: "border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-secondary)]",
    brand: "border-[var(--primary)]/20 bg-[var(--primary-soft)] text-[var(--primary)]",
    success: "border-[var(--success)]/20 bg-[var(--success-soft)] text-[var(--success)]",
    warning: "border-[var(--warning)]/20 bg-[var(--warning-soft)] text-[var(--warning)]",
    danger: "border-[var(--error)]/20 bg-[var(--error-soft)] text-[var(--error)]",
  };

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", toneClasses[tone])}>
      {children}
    </span>
  );
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, any>[];
  data: TData[];
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<TData>({
  columns,
  data,
  pageSize = 10,
  onRowClick,
  emptyTitle = "No records found",
  emptyDescription = "There are currently no items to display in this list.",
}: DataTableProps<TData>) {
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize,
  });

  const table = useReactTable({
    data,
    columns,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const totalPages = table.getPageCount();
  const pageIndex = table.getState().pagination.pageIndex;
  const startRow = data.length ? pageIndex * pageSize + 1 : 0;
  const endRow = Math.min((pageIndex + 1) * pageSize, data.length);
  const rows = table.getRowModel().rows;

  return (
    <div className="w-full overflow-hidden rounded-2xl bg-[var(--surface)] shadow-[var(--shadow-sm)]">
      <div className="custom-scrollbar w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="select-none border-b border-[var(--border)] bg-[var(--surface-soft)]">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-[var(--border)]">
            {rows.length ? (
              rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onRowClick(row.original);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    "transition-colors hover:bg-[var(--surface-soft)]/50",
                    onRowClick && "cursor-pointer hover:bg-[var(--surface-soft)]",
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-4 py-3.5 text-[var(--text-primary)]">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-[var(--text-muted)]">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--surface-soft)] text-[var(--text-muted)]">
                      <Inbox size={24} />
                    </div>
                    <strong className="text-sm font-semibold text-[var(--text-primary)]">{emptyTitle}</strong>
                    <p className="max-w-sm text-xs">{emptyDescription}</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data.length > pageSize && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-3 text-xs text-[var(--text-muted)] sm:flex-row">
          <span>
            Showing <strong className="text-[var(--text-primary)]">{startRow}</strong> to{" "}
            <strong className="text-[var(--text-primary)]">{endRow}</strong> of{" "}
            <strong className="text-[var(--text-primary)]">{data.length}</strong> items
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-soft)] disabled:pointer-events-none disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-medium text-[var(--text-primary)]">
              Page {pageIndex + 1} of {Math.max(1, totalPages)}
            </span>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-soft)] disabled:pointer-events-none disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
