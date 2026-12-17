"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageSkeleton } from "@/components/ui/Skeleton";

function Success() {
  const sp = useSearchParams();
  const { user } = useSession();
  const added = Number(sp.get("added") || 0);
  return (
    <div className="container-page flex justify-center py-16">
      <Card className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600" aria-hidden="true">✓</div>
        <h1 className="mt-4 text-2xl font-semibold">Payment successful</h1>
        <p className="mt-1 text-xs font-medium uppercase tracking-wide text-amber-700">Demo mode, no real charge</p>
        <p className="mt-3 text-slate-600">{added > 0 ? `${added} credits added.` : "Your purchase is complete."} {user && `Balance: ${user.credits} credits.`}</p>
        {sp.get("id") && <p className="mt-1 text-xs text-slate-400">Ref: {sp.get("id")}</p>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <LinkButton href="/find">Find emails</LinkButton>
          <LinkButton href="/account" variant="secondary">View account</LinkButton>
        </div>
      </Card>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Success /></Suspense>;
}
