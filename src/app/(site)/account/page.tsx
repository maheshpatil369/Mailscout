"use client";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { plans } from "@/config/site";
import { api } from "@/lib/client";
import { fmtDate, inr } from "@/lib/format";
import { useSession, type ClientUser } from "@/components/SessionProvider";
import { Button, LinkButton } from "@/components/ui/Button";
import { Badge, Card, EmptyState, StatusBadge } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { CardsSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { DemoBanner } from "@/components/DemoBanner";

type Data = {
  user: ClientUser;
  payments: { id: string; kind: string; packId: string; credits: number; amountPaise: number; mode: string; createdAt: string }[];
  ledger: { id: string; delta: number; reason: string; balance: number; createdAt: string }[];
  searches: { id: string; firstName: string; lastName: string; domain: string; status: string; charged: boolean; createdAt: string }[];
  searchCount: number;
};

function Account() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, loading, setUser } = useSession();
  const [data, setData] = useState<Data | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(sp.get("upgrade") === "PRO");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<Data>("/api/account").then(setData).catch((e) => toast.error(e.message)), []);

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent("/account" + (sp.get("upgrade") ? "?upgrade=PRO" : ""))}`);
    if (user) load();
  }, [loading, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function upgrade() {
    setBusy(true);
    try {
      const r = await api<{ credits: number; plan: ClientUser["plan"] }>("/api/plan/upgrade", { method: "POST", json: { plan: "PRO" } });
      setUser({ ...user!, plan: r.plan, credits: r.credits });
      toast.success("You're on Pro (demo)");
      setUpgradeOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upgrade failed");
    } finally {
      setBusy(false);
    }
  }
  async function cancelPlan() {
    if (!confirm("Cancel Pro? You'll keep your remaining credits.")) return;
    await api("/api/plan/upgrade", { method: "DELETE" }).then(() => toast.success("Subscription cancelled")).catch((e) => toast.error(e.message));
    const me = await api<{ user: ClientUser }>("/api/auth/me");
    setUser(me.user);
    load();
  }
  async function deleteHistory() {
    if (!confirm("Delete all your search history, saved lists and bulk jobs? This can't be undone.")) return;
    await api("/api/account", { method: "DELETE", json: { scope: "history" } }).then(() => toast.success("Your data was deleted")).catch((e) => toast.error(e.message));
    load();
  }
  async function deleteAccount() {
    setBusy(true);
    try {
      await api("/api/account", { method: "DELETE", json: { scope: "account", password: pw } });
      setUser(null);
      toast.success("Account deleted");
      router.push("/");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user || !data)
    return (
      <div className="container-page space-y-6 py-12">
        <CardsSkeleton count={3} />
        <TableSkeleton rows={5} cols={4} />
      </div>
    );

  const planDef = plans.find((p) => p.id === data.user.plan)!;
  const isPro = data.user.plan === "PRO";

  return (
    <div className="container-page space-y-8 py-10 sm:py-14">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">Account</h1>
        <p className="mt-1 text-slate-600">{data.user.email}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-600">Current plan</p>
          <p className="mt-1 flex items-center gap-2 text-xl font-semibold">{planDef.name} {isPro && <Badge tone="orange">Active</Badge>}</p>
          {data.user.planRenewsAt && <p className="mt-1 text-xs text-slate-500">Renews {fmtDate(data.user.planRenewsAt)}</p>}
          <div className="mt-4 flex gap-2">
            {isPro ? <Button variant="secondary" size="sm" onClick={cancelPlan}>Cancel plan</Button> : <Button size="sm" onClick={() => setUpgradeOpen(true)}>Upgrade to Pro</Button>}
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-600">Credits</p>
          <p className="mt-1 text-xl font-semibold">{data.user.credits}</p>
          <LinkButton href="/payment" size="sm" variant="secondary" className="mt-4">Buy credits</LinkButton>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-600">Total searches</p>
          <p className="mt-1 text-xl font-semibold">{data.searchCount}</p>
          {isPro && (
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <Link href="/pro/bulk" className="font-medium text-brand-700 hover:underline">Bulk</Link>
              <Link href="/pro/verify" className="font-medium text-brand-700 hover:underline">Re-verify</Link>
              <Link href="/pro/lists" className="font-medium text-brand-700 hover:underline">Lists</Link>
            </div>
          )}
        </Card>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent searches</h2>
        {data.searches.length === 0 ? (
          <EmptyState title="No searches yet" action={<LinkButton href="/find" size="sm">Find an email</LinkButton>} />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-slate-600"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Domain</th><th className="px-4 py-3 font-medium">Result</th><th className="px-4 py-3 font-medium">Charged</th><th className="px-4 py-3 font-medium">Date</th></tr></thead>
              <tbody>
                {data.searches.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">{s.firstName} {s.lastName}</td>
                    <td className="px-4 py-3 text-slate-600">{s.domain}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-4 py-3 text-slate-600">{s.charged ? "Yes" : "No"}</td>
                    <td className="px-4 py-3 text-slate-500">{fmtDate(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Payments</h2>
          {data.payments.length === 0 ? <EmptyState title="No payments yet" /> : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {data.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span>{p.kind === "subscription" ? "Pro subscription" : `${p.credits} credits`} {p.mode === "demo" && <Badge tone="amber">demo</Badge>}<br /><span className="text-xs text-slate-500">{fmtDate(p.createdAt)}</span></span>
                  <span className="font-medium">{inr(p.amountPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">Credit history</h2>
          {data.ledger.length === 0 ? <EmptyState title="No credit activity" /> : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {data.ledger.map((l) => (
                <li key={l.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="capitalize">{l.reason}<br /><span className="text-xs text-slate-500">{fmtDate(l.createdAt)}</span></span>
                  <span className={l.delta > 0 ? "font-medium text-emerald-700" : "text-slate-700"}>{l.delta > 0 ? `+${l.delta}` : l.delta} <span className="text-xs text-slate-400">({l.balance})</span></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-red-200 p-5">
        <h2 className="font-semibold text-red-700">Your data</h2>
        <p className="mt-1 text-sm text-slate-600">Delete your search history, saved lists and bulk results, or delete your whole account.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={deleteHistory}>Delete my history</Button>
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>Delete account</Button>
        </div>
      </section>

      <Modal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} title="Upgrade to Pro">
        <DemoBanner />
        <ul className="mt-4 space-y-1 text-sm text-slate-600">{plans.find((p) => p.id === "PRO")!.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
        <p className="mt-4 font-semibold">{plans.find((p) => p.id === "PRO")!.priceLabel}</p>
        {/* TODO(razorpay): Razorpay Subscriptions checkout */}
        <Button className="mt-4 w-full" onClick={upgrade} loading={busy}>Pay & upgrade (demo)</Button>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete account">
        <p className="text-sm text-slate-600">This permanently deletes your account, credits, lists and history.</p>
        <Input className="mt-4" type="password" label="Confirm your password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        <Button variant="danger" className="mt-4 w-full" onClick={deleteAccount} loading={busy} disabled={!pw}>Delete permanently</Button>
      </Modal>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="container-page py-12"><CardsSkeleton count={3} /></div>}><Account /></Suspense>;
}
