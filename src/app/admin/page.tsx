"use client";
import { useState } from "react";
import { useApi } from "@/lib/useApi";
import { fmtNum, inr } from "@/lib/format";
import { PageHeader, Card, StatusBadge } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import { CardsSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/admin/DataTable";
import { FreePaidChart, TrendChart } from "@/components/admin/Charts";

type Overview = {
  totals: { searches: number; freeUsed: number; paidUsed: number; uniqueIps: number; users: number; signups: number; creditsUsed: number; revenuePaise: number; errorRate: number; errorsInRange: number };
  statusCounts: Record<string, number>;
  series: { date: string; searches: number; free: number; paid: number }[];
  byPlan: { plan: string; users: number; credits: number; searches: number }[];
};

export default function AdminOverview() {
  const [days, setDays] = useState("30");
  const { data, error } = useApi<Overview>(`/api/admin/overview?days=${days}`);
  return (
    <>
      <PageHeader
        title="Overview"
        description="Revenue shown is demo-mode payments until Razorpay is connected."
        actions={
          <Select aria-label="Date range" value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </Select>
        }
      />
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!data ? (
        <div className="space-y-6"><CardsSkeleton count={8} /><Skeleton className="h-72 w-full" /></div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total searches" value={fmtNum(data.totals.searches)} />
            <StatCard label="Free vs paid (charged)" value={`${fmtNum(data.totals.freeUsed)} / ${fmtNum(data.totals.paidUsed)}`} />
            <StatCard label="Unique IPs" value={fmtNum(data.totals.uniqueIps)} />
            <StatCard label="Users" value={fmtNum(data.totals.users)} sub={`${data.totals.signups} new in range`} />
            <StatCard label="Credits used" value={fmtNum(data.totals.creditsUsed)} />
            <StatCard label="Revenue (demo)" value={inr(data.totals.revenuePaise)} />
            <StatCard label="Server error rate" value={`${data.totals.errorRate}%`} sub="5xx errors / searches in range" />
            <StatCard label="Errors logged" value={fmtNum(data.totals.errorsInRange)} sub="All API errors in range" />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Searches per day</h2>
              <div className="mt-4"><TrendChart data={data.series} dataKey="searches" name="Searches" /></div>
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Charged searches: free vs paid</h2>
              <div className="mt-4"><FreePaidChart data={data.series} /></div>
            </Card>
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Results in range</h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {["VERIFIED", "LIKELY", "UNVERIFIED", "NOT_FOUND"].map((s) => (
                  <li key={s} className="flex items-center justify-between py-2 text-sm"><StatusBadge status={s} /><span className="font-medium">{fmtNum(data.statusCounts[s] ?? 0)}</span></li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Usage by plan</h2>
              <table className="mt-4 w-full text-sm">
                <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2 font-medium">Plan</th><th className="font-medium">Users</th><th className="font-medium">Searches</th><th className="font-medium">Credit balance</th></tr></thead>
                <tbody>
                  {data.byPlan.map((p) => (
                    <tr key={p.plan} className="border-t border-slate-100"><td className="py-2">{p.plan === "ANON" ? "Anonymous" : p.plan}</td><td>{p.plan === "ANON" ? "—" : p.users}</td><td>{fmtNum(p.searches)}</td><td>{p.plan === "ANON" ? "—" : fmtNum(p.credits)}</td></tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
