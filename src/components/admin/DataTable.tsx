"use client";
import { cn } from "@/lib/cn";
import { TableSkeleton } from "../ui/Skeleton";
import { EmptyState } from "../ui/Card";

export type Column<T> = { key: string; header: string; cell: (r: T) => React.ReactNode; className?: string };

export function DataTable<T extends object>({ columns, rows, loading, error, empty = "Nothing here yet", rowKey, onRowClick }: {
  columns: Column<T>[];
  rows: T[] | undefined;
  loading: boolean;
  error?: string | null;
  empty?: string;
  rowKey?: (r: T) => string;
  onRowClick?: (r: T) => void;
}) {
  if (loading && !rows) return <TableSkeleton cols={Math.min(columns.length, 6)} />;
  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!rows?.length) return <EmptyState title={empty} />;
  return (
    <div className={cn("overflow-x-auto rounded-xl border border-slate-200 bg-white", loading && "opacity-60")}>
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>{columns.map((c) => <th key={c.key} scope="col" className={cn("px-4 py-3 font-medium", c.className)}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey ? rowKey(r) : ((r as { id?: string }).id ?? i)} className={cn("border-t border-slate-100 align-top", onRowClick && "cursor-pointer hover:bg-slate-50")} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => <td key={c.key} className={cn("px-4 py-3", c.className)}>{c.cell(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatCard({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">{children}</div>;
}
