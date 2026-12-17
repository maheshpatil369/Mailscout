import Link from "next/link";
import { site, plans } from "@/config/site";
import { LinkButton } from "@/components/ui/Button";

const steps = [
  { n: "1", title: "Paste a LinkedIn link or type a name", body: "We read the name from the link text only. Add the company or its website." },
  { n: "2", title: "We check the mail server", body: "We try the common address formats, look up the domain's mail servers, and ask each server whether the mailbox exists." },
  { n: "3", title: "Get a clear answer", body: "Every result is labelled Verified, Likely, or Unverified. You only pay for Verified and Likely." },
];

const faqs = [
  { q: "Do I need an account to try it?", a: `No. You get ${site.freeTriesDefault} free lookups without signing up. You only need an account when you buy credits.` },
  { q: "When am I charged?", a: `Only when we return a Verified or Likely email. Not found and Unverified results are free. Each charged lookup costs ₹${site.pricePerEmailInr} (one credit).` },
  { q: "Do you scrape LinkedIn?", a: "No. We never open or fetch LinkedIn pages. We only read the name in the URL you paste, and you confirm it before searching." },
  { q: "Do you keep a database of people's emails?", a: "No. We don't store the emails we find in a shared database. Search logs keep only the name, the domain, and the result status, for 90 days." },
  { q: "What does catch-all mean?", a: "Some companies' mail servers accept every address, so no individual mailbox can be confirmed. For those we return the most likely format and label it Likely." },
];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-slate-100">
        <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden="true" /> ₹{site.pricePerEmailInr} per email found · No result, no charge
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-[2.75rem] xl:text-5xl">
              Find anyone's work email. <span className="text-slate-500">Verified before you send.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Paste a LinkedIn link or enter a name and company. {site.name} checks the mail server directly and tells you exactly how confident it is.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <LinkButton href="/find" size="lg">Find Email</LinkButton>
              <LinkButton href="/pricing" size="lg" variant="secondary">See pricing</LinkButton>
            </div>
            <p className="mt-4 text-sm text-slate-500">{site.freeTriesDefault} free lookups. No signup or card needed.</p>
          </div>
          <div aria-hidden="true" className="relative">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex gap-1 text-xs">
                <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-900">LinkedIn URL</span>
                <span className="px-2.5 py-1 text-slate-500">Handle</span>
                <span className="px-2.5 py-1 text-slate-500">Name + domain</span>
              </div>
              <div className="mt-4 rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-500">linkedin.com/in/priya-sharma-4a1b</div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border border-slate-200 px-3 py-2.5">Priya</div>
                <div className="rounded-lg border border-slate-200 px-3 py-2.5">Sharma</div>
              </div>
              <div className="mt-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm">example.com</div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">Verified</span>
                <p className="mt-2 font-mono text-base font-semibold text-slate-900">priya.sharma@example.com</p>
                <div className="mt-2 h-1.5 w-2/3 rounded-full bg-slate-100"><div className="h-full w-[96%] rounded-full bg-emerald-500" /></div>
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-slate-400">Illustration with sample data</p>
          </div>
        </div>
      </section>

      <section className="container-page py-16 md:py-20">
        <h2 className="text-2xl font-semibold sm:text-3xl">How it works</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">{s.n}</span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-100 bg-slate-50">
        <div className="container-page grid gap-6 py-12 sm:grid-cols-3">
          {site.stats.items.map((s) => (
            <div key={s.label}>
              <p className="text-3xl font-semibold text-slate-900">{s.value}</p>
              <p className="mt-1 text-sm text-slate-600">{s.label}</p>
            </div>
          ))}
          {site.stats.placeholder && <p className="text-xs text-slate-400 sm:col-span-3">Placeholder figures. Replace in src/config/site.ts before launch.</p>}
        </div>
      </section>

      <section className="container-page py-16 md:py-20">
        <div className="grid gap-10 lg:grid-cols-3">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Simple pricing</h2>
            <p className="mt-3 text-slate-600">Pay per email found, or go Pro for bulk lookups and a lower rate.</p>
            <Link href="/pricing" className="mt-4 inline-block font-medium text-brand-700 hover:underline">Full pricing →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-2">
            {plans.filter((p) => !p.comingSoon).map((p) => (
              <div key={p.id} className="rounded-xl border border-slate-200 p-5">
                <p className="font-medium">{p.name}</p>
                <p className="mt-2 text-xl font-semibold">{p.priceLabel}</p>
                <p className="mt-2 text-sm text-slate-600">{p.features[0]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100">
        <div className="container-page py-16 md:py-20">
          <h2 className="text-2xl font-semibold sm:text-3xl">Questions</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {faqs.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-2 text-slate-600">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-semibold text-white">Try it on someone you need to reach</h2>
            <p className="mt-2 text-slate-300">{site.freeTriesDefault} free lookups. No signup needed.</p>
          </div>
          <LinkButton href="/find" size="lg">Find Email</LinkButton>
        </div>
      </section>
    </>
  );
}
