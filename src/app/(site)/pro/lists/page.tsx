"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { fmtDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { TableSkeleton } from "@/components/ui/Skeleton";

type L = { id: string; name: string; count: number; updatedAt: string };

export default function ListsPage() {
  const { data, loading, reload } = useApi<{ lists: L[] }>("/api/lists");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/lists", { method: "POST", json: { name } });
      setName("");
      toast.success("List created");
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Saved lists" description="Group contacts by campaign. You can rename, export, or delete them at any time." />
      <Card className="mb-6 p-5">
        <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input className="flex-1" label="New list name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Q1 outreach: fintech" />
          <Button type="submit" loading={busy} disabled={!name.trim()}>Create list</Button>
        </form>
      </Card>
      {loading && !data ? <TableSkeleton rows={4} cols={3} /> : !data?.lists.length ? (
        <EmptyState title="No lists yet" body="Create a list, then save single results from Find Email or found contacts from a bulk job." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.lists.map((l) => (
            <li key={l.id}>
              <Link href={`/pro/lists/${l.id}`} className="block rounded-xl border border-slate-200 bg-white p-5 shadow-soft hover:border-brand-300">
                <p className="font-semibold text-slate-900">{l.name}</p>
                <p className="mt-1 text-sm text-slate-600">{l.count} contacts</p>
                <p className="mt-3 text-xs text-slate-400">Updated {fmtDate(l.updatedAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
