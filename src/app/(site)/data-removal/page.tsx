"use client";
import { useState } from "react";
import { toast } from "sonner";
import { site } from "@/config/site";
import { api, ClientApiError } from "@/lib/client";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Card } from "@/components/ui/Card";

export default function DataRemovalPage() {
  const [f, setF] = useState({ fullName: "", email: "", requestType: "erasure", details: "", confirm: false, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [ref, setRef] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const r = await api<{ reference: string }>("/api/data-removal", { method: "POST", json: f });
      setRef(r.reference);
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      toast.error(err instanceof Error ? err.message : "Couldn't submit request");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page max-w-2xl py-14 sm:py-20">
      <h1 className="text-3xl font-semibold">Data Removal Request</h1>
      <p className="mt-3 text-slate-600">
        Under the Digital Personal Data Protection Act, 2023, you can ask us to erase, correct, or give you access to your personal data, or to withdraw consent. If you want your email address blocked from appearing in {site.name} results, choose "Erase my data".
      </p>
      <Card className="mt-8 p-6 sm:p-8">
        {ref ? (
          <div className="py-8 text-center">
            <h2 className="text-xl font-semibold">Request received</h2>
            <p className="mt-2 text-slate-600">Your reference number is <strong className="font-mono">{ref}</strong>. We'll acknowledge it within 48 hours and respond within 30 days.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Input label="Full name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} error={errors.fullName} required />
            <Input label="Email address this request is about" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} required />
            <Select label="Request type" value={f.requestType} onChange={(e) => setF({ ...f, requestType: e.target.value })}>
              <option value="erasure">Erase my data / block my email</option>
              <option value="correction">Correct my data</option>
              <option value="access">Access a summary of my data</option>
              <option value="withdraw_consent">Withdraw consent</option>
            </Select>
            <Textarea label="Details (optional)" value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} />
            <label className="flex items-start gap-2 text-sm text-slate-600">
              <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" checked={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.checked })} />
              <span>I confirm that I am the person named above, or am authorised to act on their behalf. I understand you may contact me to verify my identity.</span>
            </label>
            {errors.confirm && <p className="text-xs text-red-600">{errors.confirm}</p>}
            <input type="text" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
            <Button type="submit" loading={loading}>Submit request</Button>
          </form>
        )}
      </Card>
      <p className="mt-6 text-sm text-slate-500">Grievance Officer: {site.grievanceOfficer.name} ({site.grievanceOfficer.email})</p>
    </div>
  );
}
