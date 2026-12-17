import Link from "next/link";
import { site } from "@/config/site";

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#F97316" />
      <path d="M7 11.5 16 17l9-5.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="7" y="9" width="18" height="14" rx="2.5" stroke="#fff" strokeWidth="2.2" fill="none" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900" aria-label={`${site.name} home`}>
      <LogoMark />
      <span className="text-[17px]">{site.name}</span>
    </Link>
  );
}
