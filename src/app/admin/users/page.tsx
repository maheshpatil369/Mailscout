"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { fmtDate } from "@/lib/format";
import { qs, useApi, useDebounced } from "@/lib/useApi";
import { site } from "@/config/site";
import { Badge, PageHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable, FilterBar } from "@/components/admin/DataTable";

type Row = { id: string; email: string; name: string | null; role: string; plan: string; credits: number; suspended: boolean; freeLimitOverride: number | null; createdAt: string; _count: { searches: number; payments: number } };

export default function UsersPage() {
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<{ total: number; pageSize: number; rows: Row[] }>(`/api/admin/users?${qs({ q: dq, plan, status, page })}`);
  const [sel, setSel] = useState<Row | null>(null);
  const [delta, setDelta] = useState(0);
  const [limit, setLimit] = useState<number>(3);

  async function patch(body: Record<string, unknown>) {
    try {
      await api(`/api/admin/users/${sel!.id}`, { method: "PATCH", json: body });
      toast.success("User updated");
      setSel(null);
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }
  async function limitAction(action: string) {
    try {
      await api("/api/admin/limits", { method: "POST", json: { target: "user", userId: sel!.id, action, limit } });
      toast.success("Updated");
      setSel(null);
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <>
      <PageHeader title="Users" />
      <FilterBar>
        <Input className="sm:w-72" placeholder="Search email or name" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        <Select aria-label="Plan" value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }}>
          <option value="all">All plans</option><option value="FREE">Free</option><option value="PAYG">Pay as you go</option><option value="PRO">Pro</option><option value="BUSINESS">Business</option>
        </Select>
        <Select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option>
        </Select>
      </FilterBar>
      <DataTable<Row>
        loading={loading}
        error={error}
        rows={data?.rows}
        onRowClick={(r) => { setSel(r); setDelta(0); setLimit(r.freeLimitOverride ?? site.freeTriesDefault); }}
        empty="No users found"
        columns={[
          { key: "email", header: "User", cell: (r) => <div><div className="font-medium text-slate-900">{r.email}</div><div className="text-xs text-slate-500">{r.name}</div></div> },
          { key: "plan", header: "Plan", cell: (r) => <span>{r.plan} {r.role === "ADMIN" && <Badge tone="orange">admin</Badge>}</span> },
          { key: "credits", header: "Credits", cell: (r) => r.credits },
          { key: "searches", header: "Searches", cell: (r) => r._count.searches },
          { key: "created", header: "Joined", cell: (r) => fmtDate(r.createdAt) },
          { key: "status", header: "Status", cell: (r) => (r.suspended ? <Badge tone="red">Suspended</Badge> : <Badge tone="green">Active</Badge>) },
        ]}
      />
      {data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.email ?? ""}>
        {sel && (
          <div className="space-y-5">
            <div className="flex items-end gap-2">
              <Input type="number" label={`Adjust credits (current: ${sel.credits})`} value={delta} onChange={(e) => setDelta(Number(e.target.value))} className="flex-1" hint="Use negative numbers to remove." />
              <Button className="mb-5" disabled={!delta} onClick={() => patch({ creditsDelta: delta })}>Apply</Button>
            </div>
            <Select label="Plan" defaultValue={sel.plan} onChange={(e) => patch({ plan: e.target.value })}>
              <option value="FREE">Free</option><option value="PAYG">Pay as you go</option><option value="PRO">Pro</option><option value="BUSINESS">Business</option>
            </Select>
            <div className="flex items-end gap-2">
              <Input type="number" min={0} max={site.freeTriesMax} label="Free-try limit for this user" value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="flex-1" />
              <Button variant="secondary" onClick={() => limitAction("setLimit")}>Save</Button>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <Button variant="secondary" size="sm" onClick={() => limitAction("resetUsage")}>Reset free tries</Button>
              {sel.freeLimitOverride !== null && <Button variant="secondary" size="sm" onClick={() => limitAction("clearLimit")}>Default limit</Button>}
              {sel.suspended ? <Button variant="secondary" size="sm" onClick={() => patch({ suspended: false })}>Unsuspend</Button> : <Button variant="danger" size="sm" onClick={() => patch({ suspended: true })}>Suspend</Button>}
              {sel.role === "ADMIN" ? <Button variant="ghost" size="sm" onClick={() => patch({ role: "USER" })}>Remove admin</Button> : <Button variant="ghost" size="sm" onClick={() => confirm("Make this user an admin?") && patch({ role: "ADMIN" })}>Make admin</Button>}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
