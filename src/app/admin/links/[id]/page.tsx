"use client";
import Link from "next/link";
import { use } from "react";
import { useApi } from "@/lib/useApi";
import { Card, PageHeader } from "@/components/ui/Card";
import { CardsSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/admin/DataTable";
import { TrendChart } from "@/components/admin/Charts";

type D = { link: { id: string; label: string; targetUrl: string }; total: number; uniqueIps30d: number; series: { date: string; clicks: number }[]; referrers: { host: string; n: number }[] };

export default function LinkDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useApi<D>(`/api/admin/links/${id}`);
  if (error) return <p className="text-red-700">{error}</p>;
  if (!data) return <div className="space-y-6"><CardsSkeleton count={3} /><Skeleton className="h-64" /></div>;
  const last30 = data.series.reduce((s, d) => s + d.clicks, 0);
  return (
    <>
      <Link href="/admin/links" className="text-sm text-slate-500 hover:text-slate-800">← Tracking links</Link>
      <PageHeader title={data.link.label} description={data.link.targetUrl} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total clicks" value={data.total} />
        <StatCard label="Clicks (30 days)" value={last30} />
        <StatCard label="Unique IPs (30 days)" value={data.uniqueIps30d} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold">Clicks per day</h2>
          <div className="mt-4"><TrendChart data={data.series} dataKey="clicks" name="Clicks" /></div>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Top referrers (30 days)</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {data.referrers.length ? data.referrers.map((r) => <li key={r.host} className="flex justify-between py-2"><span className="truncate">{r.host}</span><span className="font-medium">{r.n}</span></li>) : <li className="py-2 text-slate-500">No clicks yet</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
