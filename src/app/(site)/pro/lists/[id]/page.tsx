"use client";
import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { useApi } from "@/lib/useApi";
import { EmptyState, PageHeader, StatusBadge } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { TableSkeleton } from "@/components/ui/Skeleton";

type D = { list: { id: string; name: string }; items: { id: string; firstName: string; lastName: string; domain: string; email: string | null; status: string; confidence: number }[] };

export default function ListDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, loading, error, reload } = useApi<D>(`/api/lists/${id}`);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  async function rename() {
    await api(`/api/lists/${id}`, { method: "PATCH", json: { name } }).then(() => toast.success("Renamed"), (e) => toast.error(e.message));
    setEditing(false);
    reload();
  }
  async function remove() {
    if (!confirm("Delete this list and all its contacts?")) return;
    await api(`/api/lists/${id}`, { method: "DELETE" });
    toast.success("List deleted");
    router.push("/pro/lists");
  }
  async function removeItem(itemId: string) {
    await api(`/api/lists/${id}/items?itemId=${itemId}`, { method: "DELETE" }).catch((e) => toast.error(e.message));
    reload();
  }

  if (error) return <p className="text-red-700">{error}</p>;
  if (loading && !data) return <TableSkeleton />;
  if (!data) return null;
  return (
    <>
      <Link href="/pro/lists" className="text-sm text-slate-500 hover:text-slate-800">← Saved lists</Link>
      {editing ? (
        <div className="my-4 flex max-w-md gap-2"><Input className="flex-1" aria-label="List name" value={name} onChange={(e) => setName(e.target.value)} /><Button onClick={rename}>Save</Button><Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button></div>
      ) : (
        <PageHeader
          title={data.list.name}
          description={`${data.items.length} contacts`}
          actions={
            <>
              <Button variant="secondary" onClick={() => { setName(data.list.name); setEditing(true); }}>Rename</Button>
              <a href={`/api/lists/${id}/export?format=csv`} className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">CSV</a>
              <a href={`/api/lists/${id}/export?format=xlsx`} className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">Excel</a>
              <Button variant="danger" onClick={remove}>Delete</Button>
            </>
          }
        />
      )}
      {!data.items.length ? <EmptyState title="This list is empty" body="Save results from Find Email or from a completed bulk job." /> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Domain</th><th className="px-4 py-3 font-medium">Email</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3" /></tr></thead>
            <tbody>
              {data.items.map((i) => (
                <tr key={i.id} className="border-t border-slate-100">
                  <td className="px-4 py-2.5">{i.firstName} {i.lastName}</td>
                  <td className="px-4 py-2.5 text-slate-600">{i.domain}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{i.email ?? "—"}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={i.status} /></td>
                  <td className="px-4 py-2.5 text-right"><Button variant="ghost" size="sm" onClick={() => removeItem(i.id)} aria-label={`Remove ${i.firstName}`}>Remove</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
