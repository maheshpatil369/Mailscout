import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { plans } from "@/config/site";
import { LinkButton } from "@/components/ui/Button";
import { ProNav } from "@/components/pro/ProNav";

export const dynamic = "force-dynamic";

/** Plan check happens server-side here and again in every Pro API route. */
export default async function ProLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/pro/bulk");
  const isPro = user.plan === "PRO" || user.plan === "BUSINESS" || user.role === "ADMIN";
  if (!isPro) {
    const pro = plans.find((p) => p.id === "PRO")!;
    return (
      <div className="container-page max-w-2xl py-16 text-center">
        <p className="text-sm font-semibold text-brand-600">Pro feature</p>
        <h1 className="mt-2 text-3xl font-semibold">Bulk lookup, lists and re-verification</h1>
        <p className="mt-3 text-slate-600">These tools are part of the Pro plan ({pro.priceLabel}).</p>
        <ul className="mx-auto mt-6 max-w-sm space-y-2 text-left text-sm text-slate-700">{pro.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton href="/account?upgrade=PRO" size="lg">Upgrade to Pro</LinkButton>
          <Link href="/pricing" className="self-center text-sm font-medium text-slate-600 hover:text-slate-900">Compare plans</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="container-page py-8 sm:py-10">
      <ProNav />
      {children}
    </div>
  );
}
