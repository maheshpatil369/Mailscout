"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const items = [
  { href: "/pro/bulk", label: "Bulk lookup" },
  { href: "/pro/verify", label: "Re-verify" },
  { href: "/pro/lists", label: "Saved lists" },
];

export function ProNav() {
  const p = usePathname();
  return (
    <nav className="mb-8 flex gap-1 overflow-x-auto border-b border-slate-200" aria-label="Pro tools">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={p.startsWith(i.href) ? "page" : undefined} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium", p.startsWith(i.href) ? "border-brand-500 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
