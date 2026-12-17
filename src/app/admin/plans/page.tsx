"use client";
import Link from "next/link";
import { plans, creditPacks } from "@/config/site";
import { inr, fmtNum } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { Badge, Card, PageHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

type O = { byPlan: { plan: string; users: number; credits: number; searches: number }[] };

export default function PlansPage() {
  const { data } = useApi<O>("/api/admin/overview?days=30");
  return (
    <>
      <PageHeader title="Plans" description="Plan prices and packs live in src/config/site.ts. To change a user's plan, use the Users page." actions={<Link href="/admin/users?plan=PRO" className="text-sm font-medium text-brand-700 hover:underline">Manage users →</Link>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const u = data?.byPlan.find((b) => b.plan === p.id);
          return (
            <Card key={p.id} className="p-5">
              <div className="flex items-center justify-between"><h2 className="font-semibold">{p.name}</h2>{p.comingSoon && <Badge>Coming soon</Badge>}</div>
              <p className="mt-1 text-sm text-slate-600">{p.priceLabel}{p.monthlyCredits ? ` · ${p.monthlyCredits} credits/mo` : ""}</p>
              {data ? (
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                  <div><dt className="text-xs text-slate-500">Users</dt><dd className="font-semibold">{fmtNum(u?.users ?? 0)}</dd></div>
                  <div><dt className="text-xs text-slate-500">Searches 30d</dt><dd className="font-semibold">{fmtNum(u?.searches ?? 0)}</dd></div>
                  <div><dt className="text-xs text-slate-500">Credits held</dt><dd className="font-semibold">{fmtNum(u?.credits ?? 0)}</dd></div>
                </dl>
              ) : <Skeleton className="mt-4 h-10" />}
            </Card>
          );
        })}
      </div>
      <Card className="mt-6 p-5">
        <h2 className="font-semibold">Credit packs</h2>
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {creditPacks.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.name} · {p.credits} credits</span><span className="font-medium">{inr(p.pricePaise)}</span></li>)}
        </ul>
      </Card>
    </>
  );
}
