"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { api } from "@/lib/client";
import { useSession } from "../SessionProvider";
import { LinkButton, buttonClass } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { Logo } from "./Logo";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, setUser } = useSession();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    toast.success("Logged out");
    router.push("/");
  }

  const isPro = user && (user.plan === "PRO" || user.plan === "BUSINESS" || user.role === "ADMIN");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {site.nav.map((n) => (
            <Link key={n.href} href={n.href} className={cn("rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900", pathname === n.href && "text-slate-900")} aria-current={pathname === n.href ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
          {isPro && <Link href="/pro/bulk" className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Pro tools</Link>}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {loading ? (
            <Skeleton className="h-9 w-40" />
          ) : user ? (
            <>
              {user.role === "ADMIN" && <Link href="/admin" className="text-sm font-medium text-slate-600 hover:text-slate-900 px-2">Admin</Link>}
              <Link href="/account" className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                {user.credits} credits
              </Link>
              <button onClick={logout} className={buttonClass("ghost", "md")}>Log out</button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClass("ghost", "md")}>Log in</Link>
              <LinkButton href="/find">Find Email</LinkButton>
            </>
          )}
        </div>
        <button className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Toggle menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-slate-200 bg-white md:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col py-3">
            {site.nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-2 py-3 text-base font-medium text-slate-700 hover:bg-slate-50">{n.label}</Link>
            ))}
            {isPro && <Link href="/pro/bulk" className="rounded-md px-2 py-3 text-base font-medium text-slate-700">Pro tools</Link>}
            <div className="mt-2 border-t border-slate-100 pt-3">
              {user ? (
                <div className="flex flex-col gap-1">
                  <Link href="/account" className="px-2 py-3 font-medium text-slate-700">Account · {user.credits} credits</Link>
                  {user.role === "ADMIN" && <Link href="/admin" className="px-2 py-3 font-medium text-slate-700">Admin</Link>}
                  <button onClick={logout} className="px-2 py-3 text-left font-medium text-slate-700">Log out</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <LinkButton href="/login" variant="secondary" className="flex-1">Log in</LinkButton>
                  <LinkButton href="/find" className="flex-1">Find Email</LinkButton>
                </div>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
