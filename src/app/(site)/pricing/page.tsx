import type { Metadata } from "next";
import { creditPacks, plans, site } from "@/config/site";
import { inr } from "@/lib/format";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <div className="container-page py-14 sm:py-20">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold sm:text-4xl">Pricing</h1>
        <p className="mt-3 text-lg text-slate-600">₹{site.pricePerEmailInr} per email found. If we don't find a Verified or Likely email, you aren't charged.</p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => (
          <div key={p.id} className={`flex flex-col rounded-xl border p-6 ${p.id === "PRO" ? "border-brand-500 shadow-card" : "border-slate-200"}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{p.name}</h2>
              {p.id === "PRO" && <Badge tone="orange">Best value</Badge>}
              {p.comingSoon && <Badge>Coming soon</Badge>}
            </div>
            <p className="mt-3 text-2xl font-semibold">{p.priceLabel}</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2"><span className="text-brand-600" aria-hidden="true">✓</span>{f}</li>
              ))}
            </ul>
            <div className="mt-6">
              {p.id === "FREE" && <LinkButton href="/find" variant="secondary" className="w-full">Try free</LinkButton>}
              {p.id === "PAYG" && <LinkButton href="/payment" className="w-full">Buy credits</LinkButton>}
              {p.id === "PRO" && <LinkButton href="/account?upgrade=PRO" className="w-full">Upgrade to Pro</LinkButton>}
              {p.comingSoon && <LinkButton href="/contact" variant="secondary" className="w-full">Contact us</LinkButton>}
            </div>
          </div>
        ))}
      </div>

      <section className="mt-16">
        <h2 className="text-xl font-semibold">Credit packs</h2>
        <p className="mt-1 text-sm text-slate-600">One credit = one found email. Credits don't expire.</p>
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr><th className="px-4 py-3 font-medium">Pack</th><th className="px-4 py-3 font-medium">Credits</th><th className="px-4 py-3 font-medium">Price</th><th className="hidden px-4 py-3 font-medium sm:table-cell">Per email</th></tr>
            </thead>
            <tbody>
              {creditPacks.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3">{p.credits}</td>
                  <td className="px-4 py-3">{inr(p.pricePaise)}</td>
                  <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{inr(Math.round(p.pricePaise / p.credits))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Prices in INR. GST may apply.</p>
      </section>
    </div>
  );
}
