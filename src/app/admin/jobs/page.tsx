"use client";
import { useState } from "react";
import { fmtDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { Badge, PageHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import { DataTable, FilterBar } from "@/components/admin/DataTable";

type J = { id: string; fileName: string; status: string; total: number; processed: number; found: number; charged: number; createdAt: string; updatedAt: string; error: string | null; user: { email: string } };
const tone = (s: string) => (s === "COMPLETED" ? "green" : s === "FAILED" ? "red" : s === "RUNNING" ? "blue" : "slate") as "green";

export default function JobsPage() {
  const [status, setStatus] = useState("all");
  const { data, loading, error } = useApi<{ rows: J[]; counts: Record<string, number> }>(`/api/admin/jobs?status=${status}`);
  return (
    <>
      <PageHeader title="Bulk jobs" description={data ? Object.entries(data.counts).map(([k, v]) => `${k.toLowerCase()}: ${v}`).join(" · ") : undefined} />
      <FilterBar>
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {["all", "PENDING", "RUNNING", "PAUSED", "COMPLETED", "FAILED", "CANCELLED"].map((s) => <option key={s} value={s}>{s === "all" ? "All statuses" : s}</option>)}
        </Select>
      </FilterBar>
      <DataTable<J>
        loading={loading}
        error={error}
        rows={data?.rows}
        empty="No bulk jobs yet"
        columns={[
          { key: "f", header: "File", cell: (r) => <div><div className="font-medium">{r.fileName}</div><div className="text-xs text-slate-500">{r.user.email}</div></div> },
          { key: "s", header: "Status", cell: (r) => <Badge tone={tone(r.status)}>{r.status}</Badge> },
          { key: "p", header: "Progress", cell: (r) => <div className="w-32"><div className="h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(r.processed / Math.max(1, r.total)) * 100}%` }} /></div><span className="text-xs text-slate-500">{r.processed}/{r.total}</span></div> },
          { key: "fd", header: "Found", cell: (r) => r.found },
          { key: "c", header: "Charged", cell: (r) => r.charged },
          { key: "u", header: "Updated", cell: (r) => fmtDate(r.updatedAt) },
        ]}
      />
    </>
  );
}
