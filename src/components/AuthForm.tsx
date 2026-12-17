"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api, ClientApiError } from "@/lib/client";
import { Button } from "./ui/Button";
import { Input } from "./ui/Field";
import { Card } from "./ui/Card";
import { useSession, type ClientUser } from "./SessionProvider";

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/find";
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get("next"));
  const { setUser } = useSession();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const body = mode === "signup" ? f : { email: f.email, password: f.password };
      const r = await api<{ user: ClientUser }>(`/api/auth/${mode}`, { method: "POST", json: body });
      setUser(r.user);
      toast.success(mode === "signup" ? "Account created" : "Welcome back");
      router.push(next);
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError && err.details) setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      else toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const other = mode === "login" ? "signup" : "login";
  return (
    <div className="container-page flex justify-center py-14 sm:py-20">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">{mode === "login" ? "Log in" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-slate-600">{mode === "login" ? "Welcome back." : "Buy credits and keep your search history in one place."}</p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {mode === "signup" && <Input label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} autoComplete="name" required />}
          <Input label="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} autoComplete="email" required />
          <Input
            label="Password"
            type="password"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            error={errors.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            hint={mode === "signup" ? "At least 8 characters." : undefined}
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={loading}>{mode === "login" ? "Log in" : "Create account"}</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          {mode === "login" ? "New here?" : "Already have an account?"}{" "}
          <Link href={`/${other}?next=${encodeURIComponent(next)}`} className="font-medium text-brand-700 hover:underline">{mode === "login" ? "Create an account" : "Log in"}</Link>
        </p>
        {mode === "signup" && <p className="mt-4 text-center text-xs text-slate-500">By signing up you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>}
      </Card>
    </div>
  );
}
