"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { useApi } from "@/lib/useApi";
import { site } from "@/config/site";
import { Badge, Card, PageHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";

type S = { settings: { freeTriesDefault: number; searchesEnabled: boolean; maintenanceMessage: string }; env: { paymentMode: string; smtpEnabled: boolean; proxyHops: number } };

export default function SettingsPage() {
  const { data, reload } = useApi<S>("/api/admin/settings");
  const [f, setF] = useState<S["settings"] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data.settings); }, [data]);

  async function save() {
    setBusy(true);
    try {
      await api("/api/admin/settings", { method: "PATCH", json: f });
      toast.success("Settings saved");
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }
  async function purge() {
    if (!confirm(`Delete logs older than ${site.logRetentionDays} days now?`)) return;
    try {
      const r = await api<Record<string, number>>("/api/admin/settings", { method: "POST" });
      toast.success(`Purged: ${Object.entries(r).map(([k, v]) => `${v} ${k}`).join(", ")}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  if (!data || !f) return <Skeleton className="h-80 w-full max-w-2xl" />;
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Settings" />
      <Card className="space-y-5 p-6">
        <Input type="number" min={0} max={site.freeTriesMax} label={`Default free tries per IP (0–${site.freeTriesMax})`} value={f.freeTriesDefault} onChange={(e) => setF({ ...f, freeTriesDefault: Number(e.target.value) })} />
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" checked={f.searchesEnabled} onChange={(e) => setF({ ...f, searchesEnabled: e.target.checked })} />
          Searches enabled (turn off for maintenance)
        </label>
        <Input label="Maintenance message" value={f.maintenanceMessage} onChange={(e) => setF({ ...f, maintenanceMessage: e.target.value })} placeholder="Shown when searches are disabled" />
        <Button onClick={save} loading={busy}>Save settings</Button>
      </Card>
      <Card className="space-y-2 p-6 text-sm">
        <h2 className="font-semibold">Environment (read-only)</h2>
        <p>Payment mode: <Badge tone={data.env.paymentMode === "demo" ? "amber" : "green"}>{data.env.paymentMode}</Badge></p>
        <p>SMTP verification: {data.env.smtpEnabled ? <Badge tone="green">on</Badge> : <Badge>off</Badge>}</p>
        <p>Trusted proxy hops: {data.env.proxyHops}</p>
      </Card>
      <Card className="p-6 text-sm">
        <h2 className="font-semibold">Data retention</h2>
        <p className="mt-1 text-slate-600">Logs, IPs and visitor cookies older than {site.logRetentionDays} days are purged. Expired bulk jobs are deleted too. Schedule the cleanup script daily (see README) or run it now.</p>
        <Button variant="secondary" className="mt-4" onClick={purge}>Run cleanup now</Button>
      </Card>
    </div>
  );
}
