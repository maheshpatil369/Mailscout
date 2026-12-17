"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/client";
import { parseHandle, parseLinkedInUrl } from "@/lib/email/parse";
import { cn } from "@/lib/cn";
import { site } from "@/config/site";
import { useSession } from "../SessionProvider";
import { Button, LinkButton } from "../ui/Button";
import { Input } from "../ui/Field";
import { Card, StatusBadge } from "../ui/Card";
import { Skeleton } from "../ui/Skeleton";

type Tab = "linkedin" | "handle" | "manual";
type Usage = { freeLimit: number; freeUsed: number; freeLeft: number; blocked?: boolean; credits?: number };
type Result = {
  status: "VERIFIED" | "LIKELY" | "UNVERIFIED" | "NOT_FOUND";
  email: string | null;
  confidence: number;
  domain: string;
  catchAll: boolean | null;
  reason: string;
  alternatives: { email: string; confidence: number }[];
};

const tabs: { id: Tab; label: string }[] = [
  { id: "linkedin", label: "LinkedIn URL" },
  { id: "handle", label: "Handle" },
  { id: "manual", label: "Name + domain" },
];

export function FinderTool() {
  const { user, setUser } = useSession();
  const [tab, setTab] = useState<Tab>("linkedin");
  const [source, setSource] = useState("");
  const [firstName, setFirst] = useState("");
  const [lastName, setLast] = useState("");
  const [company, setCompany] = useState("");
  const [parsed, setParsed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [usage, setUsage] = useState<Usage | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    api<Usage & { user: unknown }>("/api/usage")
      .then((u) => setUsage(u))
      .catch(() => setUsage({ freeLimit: site.freeTriesDefault, freeUsed: 0, freeLeft: site.freeTriesDefault }));
  }, [user?.id]);

  const credits = user?.credits ?? 0;
  const outOfEverything = usage ? usage.freeLeft <= 0 && credits <= 0 : false;

  function switchTab(t: Tab) {
    setTab(t);
    setSource("");
    setParsed(t === "manual");
    setErrors({});
    setResult(null);
  }

  function parseSource() {
    const p = tab === "linkedin" ? parseLinkedInUrl(source) : parseHandle(source);
    if (!p) {
      setErrors({ source: tab === "linkedin" ? "That doesn't look like a LinkedIn profile URL (linkedin.com/in/…)." : "Enter a handle like @john-doe." });
      return;
    }
    setErrors({});
    setFirst(p.firstName);
    setLast(p.lastName);
    setParsed(true);
    if (!p.firstName) toast.info("We couldn't read a name from that. Please type it in.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = "First name is required.";
    if (company.trim().length < 2) errs.company = "Company name or domain is required.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    setResult(null);
    try {
      const r = await api<{ result: Result; charged: "free" | "credit" | null; usage: Usage }>("/api/search", {
        method: "POST",
        json: { inputType: tab, firstName, lastName, company },
      });
      setResult(r.result);
      setUsage(r.usage);
      if (user && typeof r.usage.credits === "number") setUser({ ...user, credits: r.usage.credits });
      if (!r.charged) toast.message("No charge for this search", { description: "You're only charged when we find a Verified or Likely email." });
    } catch (err) {
      if (err instanceof ClientApiError && err.code === "free_exhausted") {
        setExhausted(true);
        setUsage((u) => (u ? { ...u, freeLeft: 0, freeUsed: u.freeLimit } : u));
      } else if (err instanceof ClientApiError && err.code === "validation" && err.details) {
        setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      } else {
        toast.error(err instanceof Error ? err.message : "Search failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (exhausted || (outOfEverything && !result)) return <UpgradePanel loggedIn={!!user} />;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div role="tablist" aria-label="Search by" className="flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => switchTab(t.id)}
              className={cn("whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium", tab === t.id ? "bg-white text-slate-900 shadow-soft ring-1 ring-slate-200" : "text-slate-600 hover:text-slate-900")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <UsagePill usage={usage} credits={credits} loggedIn={!!user} />
      </div>

      <form onSubmit={submit} className="space-y-5 p-4 sm:p-6" noValidate>
        {tab !== "manual" && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Input
              className="flex-1"
              label={tab === "linkedin" ? "LinkedIn profile URL" : "LinkedIn handle"}
              placeholder={tab === "linkedin" ? "linkedin.com/in/john-doe-123" : "@john-doe"}
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setParsed(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !parsed) {
                  e.preventDefault();
                  parseSource();
                }
              }}
              error={errors.source}
              hint="We only read the name from the link text. We never open or scrape the profile."
            />
            {!parsed && (
              <Button type="button" variant="secondary" onClick={parseSource} disabled={!source.trim()} className="sm:mb-[22px]">
                Read name
              </Button>
            )}
          </div>
        )}

        {parsed && (
          <>
            {tab !== "manual" && <p className="text-sm text-slate-600">Check the name below and edit it if needed.</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" value={firstName} onChange={(e) => setFirst(e.target.value)} error={errors.firstName} autoComplete="off" required />
              <Input label="Last name" value={lastName} onChange={(e) => setLast(e.target.value)} error={errors.lastName} autoComplete="off" />
            </div>
            <Input
              label={tab === "manual" ? "Company domain" : "Company name or domain"}
              placeholder="acme.com"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              error={errors.company}
              hint="A website domain gives the best results."
              required
            />
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">₹{site.pricePerEmailInr} per email found. No result, no charge.</p>
              <Button type="submit" size="lg" loading={loading} className="w-full sm:w-auto">
                {loading ? "Searching…" : "Find email"}
              </Button>
            </div>
          </>
        )}
      </form>

      {(loading || result) && (
        <div className="border-t border-slate-200 p-4 sm:p-6" aria-live="polite">
          {loading ? <ResultSkeleton /> : result && <ResultCard r={result} person={{ firstName, lastName }} />}
        </div>
      )}
    </Card>
  );
}

function UsagePill({ usage, credits, loggedIn }: { usage: Usage | null; credits: number; loggedIn: boolean }) {
  if (!usage) return <Skeleton className="h-6 w-36" />;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className={cn("rounded-full px-2.5 py-1 font-medium", usage.freeLeft > 0 ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-600")}>
        Free tries left: {usage.freeLeft}/{usage.freeLimit}
      </span>
      {loggedIn && <span className="text-slate-600">{credits} credits</span>}
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Searching">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-8 w-72 max-w-full" />
      <Skeleton className="h-3 w-full" />
      <p className="text-xs text-slate-500">Checking mail servers. This usually takes a few seconds.</p>
    </div>
  );
}

function ResultCard({ r, person }: { r: Result; person: { firstName: string; lastName: string } }) {
  const { user } = useSession();
  async function copy(v: string) {
    await navigator.clipboard.writeText(v).catch(() => {});
    toast.success("Copied to clipboard");
  }
  if (r.status === "NOT_FOUND" || !r.email) {
    return (
      <div>
        <StatusBadge status="NOT_FOUND" />
        <p className="mt-2 font-medium text-slate-900">No email found for this person</p>
        <p className="mt-1 text-sm text-slate-600">{r.reason} You weren't charged.</p>
      </div>
    );
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={r.status} />
        <span className="text-xs text-slate-500">Confidence {r.confidence}%</span>
        {r.catchAll && <span className="text-xs text-slate-500">· Catch-all domain</span>}
      </div>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="break-all font-mono text-lg font-semibold text-slate-900 sm:text-xl">{r.email}</p>
        <Button variant="secondary" size="sm" onClick={() => copy(r.email!)}>Copy</Button>
      </div>
      <div className="mt-3 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-100" role="meter" aria-valuenow={r.confidence} aria-valuemin={0} aria-valuemax={100} aria-label="Confidence">
        <div className={cn("h-full rounded-full", r.status === "VERIFIED" ? "bg-emerald-500" : r.status === "LIKELY" ? "bg-amber-500" : "bg-slate-400")} style={{ width: `${r.confidence}%` }} />
      </div>
      <p className="mt-3 text-sm text-slate-600">{r.reason}</p>
      {r.status === "UNVERIFIED" && <p className="mt-1 text-sm text-slate-600">Unverified results are free.</p>}
      {r.alternatives.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Other possible formats</p>
          <ul className="mt-2 space-y-1">
            {r.alternatives.map((a) => (
              <li key={a.email} className="flex items-center gap-2 text-sm">
                <span className="font-mono text-slate-700">{a.email}</span>
                <span className="text-xs text-slate-400">{a.confidence}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {user && (user.plan === "PRO" || user.role === "ADMIN") && (
        <SaveToList item={{ ...person, domain: r.domain, email: r.email, status: r.status, confidence: r.confidence }} />
      )}
    </div>
  );
}

export function UpgradePanel({ loggedIn }: { loggedIn: boolean }) {
  const next = useMemo(() => encodeURIComponent("/payment"), []);
  return (
    <Card className="p-6 text-center sm:p-10">
      <p className="text-sm font-semibold text-brand-600">Free tries used</p>
      <h2 className="mt-2 text-2xl font-semibold">Keep finding emails for ₹{site.pricePerEmailInr} each</h2>
      <p className="mx-auto mt-2 max-w-md text-slate-600">
        You've used your free lookups. Buy a credit pack to continue. You're only charged when we find a Verified or Likely email.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        {loggedIn ? (
          <LinkButton href="/payment" size="lg">Buy credits</LinkButton>
        ) : (
          <>
            <LinkButton href={`/signup?next=${next}`} size="lg">Create account</LinkButton>
            <LinkButton href={`/login?next=${next}`} variant="secondary" size="lg">Log in</LinkButton>
          </>
        )}
      </div>
      {!loggedIn && <p className="mt-4 text-xs text-slate-500">Your earlier searches will be linked to your new account.</p>}
      <p className="mt-6 text-sm"><Link href="/pricing" className="text-brand-700 hover:underline">See pricing</Link></p>
    </Card>
  );
}

function SaveToList({ item }: { item: { firstName: string; lastName: string; domain: string; email: string | null; status: string; confidence: number } }) {
  const [lists, setLists] = useState<{ id: string; name: string }[] | null>(null);
  useEffect(() => {
    api<{ lists: { id: string; name: string }[] }>("/api/lists").then((r) => setLists(r.lists)).catch(() => setLists([]));
  }, []);
  async function save(listId: string) {
    if (!listId) return;
    await api(`/api/lists/${listId}/items`, { method: "POST", json: { items: [item] } }).then(() => toast.success("Saved to list"), (e) => toast.error(e.message));
  }
  if (!lists) return null;
  if (!lists.length) return <p className="mt-4 text-sm"><Link href="/pro/lists" className="font-medium text-brand-700 hover:underline">Create a list to save results →</Link></p>;
  return (
    <div className="mt-4 max-w-xs">
      <label className="sr-only" htmlFor="save-list">Save to list</label>
      <select id="save-list" defaultValue="" onChange={(e) => save(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <option value="">Save to list…</option>
        {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </div>
  );
}
