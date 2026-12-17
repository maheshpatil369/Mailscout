"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { fmtDate } from "@/lib/format";
import { qs, useApi, useDebounced } from "@/lib/useApi";
import { site } from "@/config/site";
import { Badge, PageHeader, StatusBadge } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { DataTable, FilterBar } from "@/components/admin/DataTable";

type Row = { ip: string; freeUsed: number; limit: number; limitOverride: number | null; blocked: boolean; lastSearchAt: string | null; firstSeenAt: string; searches: number; users: { id: string; email: string; name: string | null }[] };
type History = { rows: { id: string; firstName: string; lastName: string; domain: string; status: string; chargeType: string | null; createdAt: string; user: { email: string } | null }[] };

export default function VisitorsPage() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<{ total: number; pageSize: number; rows: Row[]; defaultLimit: number }>(`/api/admin/visitors?${qs({ q: dq, filter, page })}`);
  const [sel, setSel] = useState<Row | null>(null);
  const [limit, setLimit] = useState(3);
  const history = useApi<History>(sel ? `/api/admin/visitors/history?ip=${encodeURIComponent(sel.ip)}` : null);

  async function act(ip: string, action: string, extra: Record<string, unknown> = {}) {
    try {
      await api("/api/admin/limits", { method: "POST", json: { target: "ip", ip, action, ...extra } });
      toast.success("Updated");
      reload();
      setSel(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <>
      <PageHeader title="Visitors & limits" description={`Everyone who has searched, grouped by IP. Default free limit: ${data?.defaultLimit ?? "…"}.`} />
      <FilterBar>
        <Input className="sm:w-72" placeholder="Search IP, email or name" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        <Select aria-label="Filter" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
          <option value="all">All</option>
          <option value="exhausted">Free tries used up</option>
          <option value="override">Custom limit</option>
          <option value="blocked">Blocked</option>
        </Select>
      </FilterBar>
      <DataTable<Row>
        loading={loading}
        error={error}
        rows={data?.rows}
        rowKey={(r) => r.ip}
        onRowClick={(r) => { setSel(r); setLimit(r.limit); }}
        empty="No visitors yet"
        columns={[
          { key: "ip", header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip}</span> },
          { key: "user", header: "Username", cell: (r) => (r.users.length ? r.users.map((u) => <div key={u.id}>{u.email}</div>) : <span className="text-slate-400">Anonymous</span>) },
          { key: "free", header: "Free tries", cell: (r) => <span>{r.freeUsed}/{r.limit} {r.limitOverride !== null && <Badge tone="blue">custom</Badge>}</span> },
          { key: "searches", header: "Searches", cell: (r) => r.searches },
          { key: "last", header: "Last search", cell: (r) => (r.lastSearchAt ? fmtDate(r.lastSearchAt) : "—") },
          { key: "status", header: "Status", cell: (r) => (r.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>) },
        ]}
      />
      {data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `IP ${sel.ip}` : ""}>
        {sel && (
          <div className="space-y-5">
            <div className="flex items-end gap-2">
              <Input type="number" min={0} max={site.freeTriesMax} label={`Free-try limit (0–${site.freeTriesMax})`} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="flex-1" />
              <Button onClick={() => act(sel.ip, "setLimit", { limit })}>Save</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => act(sel.ip, "resetUsage")}>Reset used tries</Button>
              {sel.limitOverride !== null && <Button variant="secondary" size="sm" onClick={() => act(sel.ip, "clearLimit")}>Use default limit</Button>}
              {sel.blocked ? <Button variant="secondary" size="sm" onClick={() => act(sel.ip, "unblock")}>Unblock IP</Button> : <Button variant="danger" size="sm" onClick={() => act(sel.ip, "block")}>Block IP</Button>}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Search history</h3>
              {history.loading ? <TableSkeleton rows={3} cols={3} /> : (
                <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-sm">
                  {history.data?.rows.length ? history.data.rows.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span>{h.firstName} {h.lastName} <span className="text-slate-500">@ {h.domain}</span><br /><span className="text-xs text-slate-400">{fmtDate(h.createdAt)}{h.user ? ` · ${h.user.email}` : ""}</span></span>
                      <StatusBadge status={h.status} />
                    </li>
                  )) : <li className="px-3 py-4 text-slate-500">No searches</li>}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
