"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { fmtDate } from "@/lib/format";
import { qs, useApi, useDebounced } from "@/lib/useApi";
import { Badge, PageHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable, FilterBar } from "@/components/admin/DataTable";

type Row = { id: string; route: string; message: string; stack: string | null; status: number; userId: string | null; ip: string | null; resolved: boolean; createdAt: string };

export default function ErrorsPage() {
  const [q, setQ] = useState("");
  const [resolved, setResolved] = useState("open");
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<{ total: number; rows: Row[] }>(`/api/admin/errors?${qs({ q: dq, resolved, kind, page })}`);
  const [sel, setSel] = useState<Row | null>(null);

  async function toggle(r: Row) {
    await api(`/api/admin/errors/${r.id}`, { method: "PATCH", json: { resolved: !r.resolved } }).then(() => toast.success(r.resolved ? "Reopened" : "Marked resolved"), (e) => toast.error(e.message));
    setSel(null);
    reload();
  }

  return (
    <>
      <PageHeader title="Error log" description="Every API error and client crash is recorded here." />
      <FilterBar>
        <Input className="sm:w-72" placeholder="Search route, message or IP" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        <Select aria-label="Resolved" value={resolved} onChange={(e) => { setResolved(e.target.value); setPage(1); }}>
          <option value="open">Open</option><option value="resolved">Resolved</option><option value="all">All</option>
        </Select>
        <Select aria-label="Kind" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}>
          <option value="all">All kinds</option><option value="server">Server (5xx)</option><option value="client">Client / 4xx</option>
        </Select>
      </FilterBar>
      <DataTable<Row>
        loading={loading}
        error={error}
        rows={data?.rows}
        onRowClick={setSel}
        empty="No errors 🎉"
        columns={[
          { key: "t", header: "Time", cell: (r) => fmtDate(r.createdAt) },
          { key: "s", header: "Status", cell: (r) => <Badge tone={r.status >= 500 || r.status === 0 ? "red" : "amber"}>{r.status || "client"}</Badge> },
          { key: "r", header: "Route", cell: (r) => <span className="font-mono text-xs">{r.route}</span> },
          { key: "m", header: "Message", cell: (r) => <span className="line-clamp-2">{r.message}</span> },
          { key: "who", header: "User / IP", cell: (r) => <span className="font-mono text-xs">{r.userId ? r.userId.slice(-6) : "anon"} · {r.ip}</span> },
          { key: "res", header: "Resolved", cell: (r) => (r.resolved ? <Badge tone="green">Yes</Badge> : <Badge>No</Badge>) },
        ]}
      />
      {data && <Pagination page={page} pageSize={25} total={data.total} onPage={setPage} />}
      <Modal open={!!sel} onClose={() => setSel(null)} title="Error details">
        {sel && (
          <div className="space-y-3 text-sm">
            <p className="font-mono text-xs">{sel.route}</p>
            <p className="font-medium">{sel.message}</p>
            {sel.stack && <pre className="max-h-64 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{sel.stack}</pre>}
            <p className="text-xs text-slate-500">{fmtDate(sel.createdAt)} · IP {sel.ip} · user {sel.userId ?? "anon"}</p>
            <Button onClick={() => toggle(sel)}>{sel.resolved ? "Reopen" : "Mark resolved"}</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
