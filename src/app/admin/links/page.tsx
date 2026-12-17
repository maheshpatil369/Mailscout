"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/client";
import { fmtDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { Card, PageHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { DataTable } from "@/components/admin/DataTable";

type L = { id: string; label: string; targetUrl: string; createdAt: string; clicks: number; clicks7d: number };

export default function LinksPage() {
  const { data, loading, error, reload } = useApi<{ baseUrl: string; links: L[] }>("/api/admin/links");
  const [f, setF] = useState({ label: "", targetUrl: "", slug: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api("/api/admin/links", { method: "POST", json: f });
      toast.success("Link created");
      setF({ label: "", targetUrl: "", slug: "" });
      reload();
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      else toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }
  async function del(id: string) {
    if (!confirm("Delete this link and its click history?")) return;
    await api(`/api/admin/links/${id}`, { method: "DELETE" }).then(() => toast.success("Deleted"), (e) => toast.error(e.message));
    reload();
  }

  return (
    <>
      <PageHeader title="Tracking links" description="Short links that record each click, then redirect." />
      <Card className="mb-6 p-5">
        <form onSubmit={create} className="grid gap-3 md:grid-cols-[1fr_2fr_1fr_auto] md:items-end" noValidate>
          <Input label="Label" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} error={errors.label} placeholder="LinkedIn post, Jan" />
          <Input label="Target URL" value={f.targetUrl} onChange={(e) => setF({ ...f, targetUrl: e.target.value })} error={errors.targetUrl} placeholder="https://…" />
          <Input label="Slug (optional)" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} error={errors.slug} placeholder="auto" />
          <Button type="submit" loading={busy} className="md:mb-0">Create</Button>
        </form>
      </Card>
      <DataTable<L>
        loading={loading}
        error={error}
        rows={data?.links}
        empty="No tracking links yet"
        columns={[
          { key: "l", header: "Label", cell: (r) => <Link href={`/admin/links/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.label}</Link> },
          {
            key: "u",
            header: "Short URL",
            cell: (r) => {
              const url = `${data!.baseUrl}/r/${r.id}`;
              return <button className="font-mono text-xs text-slate-700 hover:text-brand-700" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Copied"))} title="Copy">{url}</button>;
            },
          },
          { key: "t", header: "Target", cell: (r) => <span className="line-clamp-1 max-w-xs break-all text-xs text-slate-500">{r.targetUrl}</span> },
          { key: "c", header: "Clicks", cell: (r) => <span className="font-medium">{r.clicks}</span> },
          { key: "c7", header: "Last 7d", cell: (r) => r.clicks7d },
          { key: "d", header: "Created", cell: (r) => fmtDate(r.createdAt) },
          { key: "x", header: "", cell: (r) => <Button variant="ghost" size="sm" onClick={() => del(r.id)}>Delete</Button> },
        ]}
      />
    </>
  );
}
