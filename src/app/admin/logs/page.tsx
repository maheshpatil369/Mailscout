"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { fmtDate, inr } from "@/lib/format";
import { qs, useApi, useDebounced } from "@/lib/useApi";
import { cn } from "@/lib/cn";
import { Badge, PageHeader, StatusBadge } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable, FilterBar, type Column } from "@/components/admin/DataTable";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = Record<string, any>;
const types = ["searches", "logins", "payments", "clicks", "contact", "removal"] as const;
type T = (typeof types)[number];
const labels: Record<T, string> = { searches: "Searches", logins: "Logins", payments: "Payments", clicks: "Clicks", contact: "Contact", removal: "Data requests" };

export default function LogsPage() {
  const [type, setType] = useState<T>("searches");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<{ total: number; rows: Any[] }>(`/api/admin/logs?${qs({ type, q: dq, from, to, page, pageSize: 25 })}`);

  async function setStatus(id: string, status: string) {
    await api(`/api/admin/requests/${id}`, { method: "PATCH", json: { status } }).then(() => toast.success("Updated"), (e) => toast.error(e.message));
    reload();
  }

  const cols: Record<T, Column<Any>[]> = {
    searches: [
      { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
      { key: "n", header: "Name", cell: (r) => `${r.firstName} ${r.lastName}` },
      { key: "d", header: "Domain", cell: (r) => r.domain },
      { key: "s", header: "Result", cell: (r) => <StatusBadge status={r.status} /> },
      { key: "c", header: "Charged", cell: (r) => r.chargeType ?? "—" },
      { key: "u", header: "User / IP", cell: (r) => <div>{r.user?.email ?? <span className="text-slate-400">anon</span>}<div className="font-mono text-xs text-slate-500">{r.ip}</div></div> },
      { key: "ms", header: "Time (ms)", cell: (r) => r.durationMs },
    ],
    logins: [
      { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
      { key: "e", header: "Email", cell: (r) => r.email },
      { key: "k", header: "Type", cell: (r) => r.kind },
      { key: "s", header: "Result", cell: (r) => (r.success ? <Badge tone="green">Success</Badge> : <Badge tone="red">Failed</Badge>) },
      { key: "ip", header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip}</span> },
    ],
    payments: [
      { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
      { key: "u", header: "User", cell: (r) => r.user?.email },
      { key: "k", header: "Item", cell: (r) => (r.kind === "subscription" ? `Plan ${r.plan}` : `${r.credits} credits`) },
      { key: "a", header: "Amount", cell: (r) => inr(r.amountPaise) },
      { key: "m", header: "Mode", cell: (r) => <Badge tone={r.mode === "demo" ? "amber" : "green"}>{r.mode}</Badge> },
    ],
    clicks: [
      { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
      { key: "l", header: "Link", cell: (r) => `${r.link?.label} (/r/${r.linkId})` },
      { key: "ref", header: "Referrer", cell: (r) => <span className="break-all text-xs">{r.referrer ?? "—"}</span> },
      { key: "ip", header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip}</span> },
      { key: "ua", header: "User agent", cell: (r) => <span className="line-clamp-2 text-xs text-slate-500">{r.userAgent}</span> },
    ],
    contact: [
      { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
      { key: "f", header: "From", cell: (r) => <div>{r.name}<div className="text-xs text-slate-500">{r.email}</div></div> },
      { key: "s", header: "Subject", cell: (r) => r.subject },
      { key: "m", header: "Message", cell: (r) => <p className="max-w-md whitespace-pre-wrap text-xs text-slate-600">{r.message}</p> },
    ],
    removal: [
      { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
      { key: "ref", header: "Ref", cell: (r) => <span className="font-mono text-xs">{r.id.slice(-8).toUpperCase()}</span> },
      { key: "w", header: "Who", cell: (r) => <div>{r.fullName}<div className="text-xs text-slate-500">{r.email}</div></div> },
      { key: "k", header: "Type", cell: (r) => r.requestType },
      { key: "d", header: "Details", cell: (r) => <p className="max-w-xs text-xs text-slate-600">{r.details}</p> },
      {
        key: "s",
        header: "Status",
        cell: (r) => (
          <select aria-label="Status" className="rounded border border-slate-300 px-2 py-1 text-xs" value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} onClick={(e) => e.stopPropagation()}>
            <option value="open">Open</option><option value="in_progress">In progress</option><option value="done">Done</option><option value="rejected">Rejected</option>
          </select>
        ),
      },
    ],
  };

  return (
    <>
      <PageHeader title="Logs" />
      <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {types.map((t) => (
          <button key={t} role="tab" aria-selected={type === t} onClick={() => { setType(t); setPage(1); }} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium", type === t ? "border-brand-500 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {labels[t]}
          </button>
        ))}
      </div>
      <FilterBar>
        <Input className="sm:w-72" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        <Input type="date" label="From" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <Input type="date" label="To" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
      </FilterBar>
      <DataTable<Any> loading={loading} error={error} rows={data?.rows} columns={cols[type]} />
      {data && <Pagination page={page} pageSize={25} total={data.total} onPage={setPage} />}
    </>
  );
}
