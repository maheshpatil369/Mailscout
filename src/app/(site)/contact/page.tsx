"use client";
import { useState } from "react";
import { toast } from "sonner";
import { site } from "@/config/site";
import { api, ClientApiError } from "@/lib/client";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Card } from "@/components/ui/Card";

export default function ContactPage() {
  const [f, setF] = useState({ name: "", email: "", subject: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api("/api/contact", { method: "POST", json: f });
      setSent(true);
      toast.success("Message sent");
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      toast.error(err instanceof Error ? err.message : "Couldn't send message");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page grid gap-12 py-14 sm:py-20 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <h1 className="text-3xl font-semibold">Contact us</h1>
        <p className="mt-3 text-slate-600">Questions about billing, accuracy, or your data? We usually reply within one business day.</p>
        <dl className="mt-8 space-y-4 text-sm">
          <div><dt className="font-medium text-slate-900">Support</dt><dd><a className="text-brand-700 hover:underline" href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a></dd></div>
          <div><dt className="font-medium text-slate-900">Grievance Officer</dt><dd className="text-slate-600">{site.grievanceOfficer.name}<br /><a className="text-brand-700 hover:underline" href={`mailto:${site.grievanceOfficer.email}`}>{site.grievanceOfficer.email}</a></dd></div>
          <div><dt className="font-medium text-slate-900">Address</dt><dd className="text-slate-600">{site.address}</dd></div>
        </dl>
      </div>
      <Card className="p-6 sm:p-8 lg:col-span-3">
        {sent ? (
          <div className="py-10 text-center">
            <h2 className="text-xl font-semibold">Thanks, we got your message</h2>
            <p className="mt-2 text-slate-600">We'll reply to {f.email}.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Name" value={f.name} onChange={set("name")} error={errors.name} autoComplete="name" required />
              <Input label="Email" type="email" value={f.email} onChange={set("email")} error={errors.email} autoComplete="email" required />
            </div>
            <Input label="Subject" value={f.subject} onChange={set("subject")} error={errors.subject} required />
            <Textarea label="Message" value={f.message} onChange={set("message")} error={errors.message} required />
            <input type="text" name="website" value={f.website} onChange={set("website")} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <Button type="submit" loading={loading}>Send message</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
