"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { LogoMark } from "../layout/Logo";

const items = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/visitors", label: "Visitors & limits" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/logs", label: "Logs" },
  { href: "/admin/errors", label: "Errors" },
  { href: "/admin/links", label: "Tracking links" },
  { href: "/admin/plans", label: "Plans" },
  { href: "/admin/jobs", label: "Bulk jobs" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav({ email }: { email: string }) {
  const p = usePathname();
  const [open, setOpen] = useState(false);
  const links = (
    <ul className="space-y-0.5">
      {items.map((i) => {
        const active = i.href === "/admin" ? p === "/admin" : p.startsWith(i.href);
        return (
          <li key={i.href}>
            <Link href={i.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={cn("block rounded-md px-3 py-2 text-sm font-medium", active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")}>
              {i.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
  return (
    <>
      <div className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2 font-semibold"><LogoMark className="h-6 w-6" /> Admin</Link>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">Menu</button>
      </div>
      {open && <nav className="border-b border-slate-200 bg-white p-3 lg:hidden" aria-label="Admin">{links}</nav>}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <Link href="/admin" className="flex h-16 items-center gap-2 border-b border-slate-200 px-5 font-semibold"><LogoMark className="h-6 w-6" /> Admin</Link>
        <nav className="flex-1 p-3" aria-label="Admin">{links}</nav>
        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          <p className="truncate">{email}</p>
          <Link href="/" className="mt-1 inline-block text-brand-700 hover:underline">← Back to site</Link>
        </div>
      </aside>
    </>
  );
}
