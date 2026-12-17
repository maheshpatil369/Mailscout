"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { creditPacks } from "@/config/site";
import { inr } from "@/lib/format";
import { api } from "@/lib/client";
import { cn } from "@/lib/cn";
import { useSession } from "@/components/SessionProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DemoBanner } from "@/components/DemoBanner";
import { PageSkeleton } from "@/components/ui/Skeleton";

export default function PaymentPage() {
  const router = useRouter();
  const { user, loading, setUser } = useSession();
  const [packId, setPackId] = useState(creditPacks[1].id);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent("/payment")}`);
  }, [loading, user, router]);

  if (loading || !user) return <PageSkeleton />;
  const pack = creditPacks.find((p) => p.id === packId)!;

  async function pay() {
    setPaying(true);
    try {
      // TODO(razorpay): create order server-side, open Razorpay Checkout, verify signature, then redirect.
      const r = await api<{ paymentId: string; credits: number; added: number }>("/api/payment/demo", { method: "POST", json: { packId } });
      setUser({ ...user!, credits: r.credits, plan: user!.plan === "FREE" ? "PAYG" : user!.plan });
      router.push(`/payment/success?id=${r.paymentId}&added=${r.added}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Payment failed");
      setPaying(false);
    }
  }

  return (
    <div className="container-page max-w-2xl py-12 sm:py-16">
      <h1 className="text-2xl font-semibold sm:text-3xl">Buy credits</h1>
      <p className="mt-2 text-slate-600">One credit is used per Verified or Likely email. Current balance: <strong>{user.credits}</strong></p>
      <div className="mt-6"><DemoBanner /></div>
      <fieldset className="mt-6 space-y-3">
        <legend className="sr-only">Choose a credit pack</legend>
        {creditPacks.map((p) => (
          <label key={p.id} className={cn("flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-colors", packId === p.id ? "border-brand-500 bg-brand-50/40 ring-1 ring-brand-500" : "border-slate-200 hover:border-slate-300")}>
            <span className="flex items-center gap-3">
              <input type="radio" name="pack" value={p.id} checked={packId === p.id} onChange={() => setPackId(p.id)} className="h-4 w-4 text-brand-600 focus:ring-brand-500" />
              <span>
                <span className="block font-medium text-slate-900">{p.name} · {p.credits} credits</span>
                {p.note && <span className="text-sm text-slate-500">{p.note}</span>}
              </span>
            </span>
            <span className="font-semibold">{inr(p.pricePaise)}</span>
          </label>
        ))}
      </fieldset>
      <Card className="mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-600">Total</p>
          <p className="text-2xl font-semibold">{inr(pack.pricePaise)}</p>
        </div>
        <Button size="lg" onClick={pay} loading={paying}>Pay {inr(pack.pricePaise)} (demo)</Button>
      </Card>
    </div>
  );
}
