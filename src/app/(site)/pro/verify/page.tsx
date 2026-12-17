"use client";
import Papa from "papaparse";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { Card, PageHeader, StatusBadge } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";

type R = { email: string; label: "valid" | "risky" | "invalid"; reason: string };
const MAX = 200;

export default function VerifyPage() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<R[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const stop = useRef(false);

  const emails = Array.from(new Set(text.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => e.includes("@")))).slice(0, MAX);

  function onFile(f?: File) {
    if (!f) return;
    if (f.size > 1024 * 1024) return toast.error("Max 1 MB");
    Papa.parse<string[]>(f, { complete: (r) => setText(r.data.flat().filter((c) => typeof c === "string" && c.includes("@")).join("\n")) });
  }

  async function run() {
    stop.current = false;
    setResults([]);
    setProgress({ done: 0, total: emails.length });
    try {
      for (let i = 0; i < emails.length && !stop.current; i += 10) {
        const batch = emails.slice(i, i + 10);
        const r = await api<{ results: R[] }>("/api/verify", { method: "POST", json: { emails: batch } });
        setResults((prev) => [...prev, ...r.results]);
        setProgress({ done: Math.min(i + 10, emails.length), total: emails.length });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Verification stopped");
    } finally {
      setProgress((p) => (p ? { ...p, total: p.done } : p));
    }
  }

  function download() {
    const csv = "email,label,reason\r\n" + results.map((r) => [r.email, r.label, `"${r.reason}"`].join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv" }));
    a.download = "verified_emails.csv";
    a.click();
  }

  const counts = results.reduce<Record<string, number>>((a, r) => ((a[r.label] = (a[r.label] ?? 0) + 1), a), {});
  const running = progress && progress.done < progress.total;

  return (
    <>
      <PageHeader title="Re-verify emails" description={`Paste or upload up to ${MAX} emails. Each one is labelled valid, risky, or invalid.`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <Textarea label="Emails (one per line, or separated by commas)" value={text} onChange={(e) => setText(e.target.value)} className="[&_textarea]:min-h-[220px] [&_textarea]:font-mono" placeholder={"jane@acme.com\njohn@example.org"} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="cursor-pointer text-sm font-medium text-brand-700 hover:underline">
              Upload CSV
              <input type="file" accept=".csv,text/csv,.txt" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            <div className="flex gap-2">
              {running && <Button variant="secondary" onClick={() => (stop.current = true)}>Stop</Button>}
              <Button onClick={run} loading={!!running} disabled={!emails.length}>Verify {emails.length || ""}</Button>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Results</h2>
            {results.length > 0 && <Button variant="secondary" size="sm" onClick={download}>Download CSV</Button>}
          </div>
          {progress && (
            <div className="mt-3">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-brand-500 transition-all" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} /></div>
              <p className="mt-1 text-xs text-slate-500">{progress.done}/{progress.total} · valid {counts.valid ?? 0} · risky {counts.risky ?? 0} · invalid {counts.invalid ?? 0}</p>
            </div>
          )}
          <ul className="mt-3 max-h-[360px] divide-y divide-slate-100 overflow-y-auto text-sm">
            {results.map((r) => (
              <li key={r.email} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0"><span className="block truncate font-mono text-xs">{r.email}</span><span className="text-xs text-slate-500">{r.reason}</span></span>
                <StatusBadge status={r.label} />
              </li>
            ))}
            {!results.length && <li className="py-8 text-center text-slate-500">No results yet</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
