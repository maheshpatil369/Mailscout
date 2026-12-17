"use client";
import Papa from "papaparse";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/client";
import { fmtDate } from "@/lib/format";
import { site } from "@/config/site";
import { useSession } from "@/components/SessionProvider";
import { Badge, Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui/Card";
import { Button, LinkButton } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useApi } from "@/lib/useApi";

type Job = { id: string; fileName: string; status: string; total: number; processed: number; found: number; charged: number; createdAt: string; error: string | null };
type Row = { id: string; firstName: string; lastName: string; domain: string; email: string | null; status: string | null; confidence: number };
type Mapping = { firstName: string; lastName: string; fullName: string; company: string };

const MAX_BYTES = 1024 * 1024;
const guess = (headers: string[], pats: RegExp[]) => headers.find((h) => pats.some((p) => p.test(h))) ?? "";

function BulkInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const jobId = sp.get("job");
  return jobId ? <JobView id={jobId} onBack={() => router.push("/pro/bulk")} /> : <Uploader onCreated={(id) => router.push(`/pro/bulk?job=${id}`)} />;
}

function Uploader({ onCreated }: { onCreated: (id: string) => void }) {
  const { user } = useSession();
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, string>[]>([]);
  const [map, setMap] = useState<Mapping>({ firstName: "", lastName: "", fullName: "", company: "" });
  const [busy, setBusy] = useState(false);
  const jobs = useApi<{ jobs: Job[] }>("/api/bulk");

  function onFile(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_BYTES) return toast.error("File is too large (max 1 MB).");
    if (!/\.csv$/i.test(f.name)) return toast.error("Please upload a .csv file.");
    Papa.parse<Record<string, string>>(f, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const hs = (res.meta.fields ?? []).filter(Boolean);
        if (!hs.length) return toast.error("Couldn't read any columns. Make sure the first row has headers.");
        if (res.data.length > site.bulkMaxRows) toast.warning(`Only the first ${site.bulkMaxRows} rows will be used.`);
        setFile(f);
        setHeaders(hs);
        setData(res.data.slice(0, site.bulkMaxRows));
        setMap({
          firstName: guess(hs, [/^first/i, /first.?name/i, /given/i]),
          lastName: guess(hs, [/^last/i, /last.?name/i, /surname/i, /family/i]),
          fullName: guess(hs, [/^name$/i, /full.?name/i]),
          company: guess(hs, [/domain/i, /website/i, /company/i, /organi[sz]ation/i]),
        });
      },
      error: () => toast.error("Couldn't parse that CSV."),
    });
  }

  const mapped = data.map((r) => {
    let first = map.firstName ? r[map.firstName] ?? "" : "";
    let last = map.lastName ? r[map.lastName] ?? "" : "";
    if (!first && map.fullName) {
      const parts = (r[map.fullName] ?? "").trim().split(/\s+/);
      first = parts[0] ?? "";
      last = parts.length > 1 ? parts[parts.length - 1] : "";
    }
    return { firstName: first.trim().slice(0, 60), lastName: last.trim().slice(0, 60), company: (map.company ? r[map.company] ?? "" : "").trim().slice(0, 200) };
  });
  const usable = mapped.filter((r) => r.firstName && r.company.length >= 2);
  const credits = user?.credits ?? 0;

  async function run() {
    setBusy(true);
    try {
      const r = await api<{ job: { id: string; skipped: number } }>("/api/bulk", { method: "POST", json: { fileName: file!.name, rows: usable } });
      toast.success("Job created");
      onCreated(r.job.id);
    } catch (e) {
      toast.error(e instanceof ClientApiError ? e.message : "Couldn't start job");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Bulk lookup" description={`Upload a CSV with names and company domains (up to ${site.bulkMaxRows} rows, 1 MB).`} />
      {!file ? (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-14 text-center hover:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500">
          <span className="font-medium text-slate-900">Choose a CSV file</span>
          <span className="mt-1 text-sm text-slate-500">Columns like first_name, last_name, domain (or name, company)</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      ) : (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Map columns · <span className="font-normal text-slate-600">{file.name}</span></h2>
              <Button variant="ghost" size="sm" onClick={() => { setFile(null); setData([]); }}>Change file</Button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(["firstName", "lastName", "fullName", "company"] as const).map((k) => (
                <Select key={k} label={{ firstName: "First name", lastName: "Last name", fullName: "Full name (if no first/last)", company: "Company / domain *" }[k]} value={map[k]} onChange={(e) => setMap({ ...map, [k]: e.target.value })}>
                  <option value="">Not mapped</option>
                  {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                </Select>
              ))}
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3 text-sm font-semibold">Preview (first 5 rows)</div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2 font-medium">First</th><th className="px-5 py-2 font-medium">Last</th><th className="px-5 py-2 font-medium">Company / domain</th></tr></thead>
                <tbody>{mapped.slice(0, 5).map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="px-5 py-2">{r.firstName || <span className="text-red-500">missing</span>}</td><td className="px-5 py-2">{r.lastName}</td><td className="px-5 py-2">{r.company || <span className="text-red-500">missing</span>}</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
          <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              <p><strong>{usable.length}</strong> usable rows{data.length - usable.length > 0 && <span className="text-slate-500"> ({data.length - usable.length} skipped: missing name or company)</span>}</p>
              <p className="mt-1 text-slate-600">Credit estimate: up to <strong>{usable.length}</strong> credits. You're only charged for Verified/Likely results. Balance: <strong>{credits}</strong></p>
              {credits < usable.length && <p className="mt-1 text-amber-700">The job pauses if you run out of credits, and you can resume it after topping up.</p>}
            </div>
            <div className="flex gap-2">
              {credits < 1 && <LinkButton href="/payment" variant="secondary">Buy credits</LinkButton>}
              <Button onClick={run} loading={busy} disabled={!usable.length || !map.company || credits < 1}>Start lookup</Button>
            </div>
          </Card>
        </div>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Your jobs</h2>
        {jobs.loading && !jobs.data ? <TableSkeleton rows={3} cols={4} /> : !jobs.data?.jobs.length ? <EmptyState title="No bulk jobs yet" /> : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {jobs.data.jobs.map((j) => (
              <li key={j.id}>
                <button onClick={() => onCreated(j.id)} className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-slate-50">
                  <span><span className="font-medium">{j.fileName}</span><br /><span className="text-xs text-slate-500">{fmtDate(j.createdAt)} · {j.processed}/{j.total} processed · {j.found} found</span></span>
                  <Badge tone={j.status === "COMPLETED" ? "green" : j.status === "PAUSED" ? "amber" : "slate"}>{j.status}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function JobView({ id, onBack }: { id: string; onBack: () => void }) {
  const { refresh } = useSession();
  const [job, setJob] = useState<Job | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const stop = useRef(false);
  const [lists, setLists] = useState<{ id: string; name: string }[]>([]);

  const load = useCallback(async () => {
    const r = await api<{ job: Job; rows: Row[] }>(`/api/bulk/${id}`);
    setJob(r.job);
    setRows(r.rows);
    return r.job;
  }, [id]);

  const loop = useCallback(async () => {
    stop.current = false;
    setRunning(true);
    try {
      while (!stop.current) {
        const r = await api<{ job: Job; done: boolean; paused?: boolean; busy?: boolean }>(`/api/bulk/${id}/process`, { method: "POST" });
        setJob(r.job);
        if (r.busy) await new Promise((res) => setTimeout(res, 1500));
        if (r.done || r.paused) break;
        const fresh = await api<{ job: Job; rows: Row[] }>(`/api/bulk/${id}`);
        setRows(fresh.rows);
      }
      await load();
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Processing stopped");
    } finally {
      setRunning(false);
    }
  }, [id, load, refresh]);

  useEffect(() => {
    load().then((j) => { if (["PENDING", "RUNNING"].includes(j.status)) loop(); }).catch((e) => toast.error(e.message));
    api<{ lists: { id: string; name: string }[] }>("/api/lists").then((r) => setLists(r.lists)).catch(() => {});
    return () => { stop.current = true; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function cancel() {
    stop.current = true;
    await api(`/api/bulk/${id}?mode=cancel`, { method: "DELETE" }).catch(() => {});
    load();
  }
  async function saveToList(listId: string) {
    if (!listId) return;
    await api<{ added: number }>(`/api/lists/${listId}/items`, { method: "POST", json: { fromJobId: id, onlyFound: true } }).then((r) => toast.success(`Added ${r.added} contacts`), (e) => toast.error(e.message));
  }

  if (!job) return <TableSkeleton />;
  const pct = Math.round((job.processed / Math.max(1, job.total)) * 100);
  return (
    <>
      <button onClick={onBack} className="text-sm text-slate-500 hover:text-slate-800">← All jobs</button>
      <PageHeader
        title={job.fileName}
        description={`${job.total} rows · ${job.found} found · ${job.charged} credits used`}
        actions={
          <>
            {job.status === "COMPLETED" && (
              <>
                <a className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50" href={`/api/bulk/${id}/export?format=csv`}>Download CSV</a>
                <a className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50" href={`/api/bulk/${id}/export?format=xlsx`}>Download Excel</a>
              </>
            )}
          </>
        }
      />
      <Card className="p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{job.status === "COMPLETED" ? "Completed" : running ? "Processing…" : job.status}</span>
          <span className="text-slate-600">{job.processed}/{job.total} ({pct}%)</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Job progress">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        {job.error && <p className="mt-3 text-sm text-amber-700">{job.error}</p>}
        <p className="mt-3 text-xs text-slate-500">You can leave this page. Progress is saved, and processing continues when you come back to this job.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {!running && ["PAUSED", "PENDING", "RUNNING"].includes(job.status) && <Button onClick={loop}>Resume</Button>}
          {job.status === "PAUSED" && <LinkButton href="/payment" variant="secondary">Buy credits</LinkButton>}
          {running && <Button variant="secondary" onClick={() => (stop.current = true)}>Pause</Button>}
          {!["COMPLETED", "CANCELLED"].includes(job.status) && <Button variant="ghost" onClick={cancel}>Cancel job</Button>}
          {job.status === "COMPLETED" && lists.length > 0 && (
            <Select aria-label="Save found contacts to list" defaultValue="" onChange={(e) => saveToList(e.target.value)}>
              <option value="">Save found to list…</option>
              {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select>
          )}
        </div>
      </Card>
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Company</th><th className="px-4 py-3 font-medium">Email</th><th className="px-4 py-3 font-medium">Result</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5">{r.firstName} {r.lastName}</td>
                <td className="px-4 py-2.5 text-slate-600">{r.domain}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{r.email ?? "—"}</td>
                <td className="px-4 py-2.5">{r.status && <StatusBadge status={r.status} />}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Results will appear here as rows are processed.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function BulkPage() {
  return <Suspense fallback={<TableSkeleton />}><BulkInner /></Suspense>;
}
