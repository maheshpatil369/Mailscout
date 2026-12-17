import Link from "next/link";
import { site } from "@/config/site";
import { LogoMark } from "./Logo";

const cols = [
  { title: "Product", links: [{ href: "/find", label: "Find Email" }, { href: "/pricing", label: "Pricing" }, { href: "/pro/bulk", label: "Bulk lookup (Pro)" }, { href: "/pro/verify", label: "Re-verify (Pro)" }] },
  { title: "Company", links: [{ href: "/about", label: "About" }, { href: "/contact", label: "Contact" }] },
  { title: "Legal", links: [{ href: "/privacy", label: "Privacy Policy" }, { href: "/terms", label: "Terms of Service" }, { href: "/data-removal", label: "Data Removal Request" }] },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="container-page grid gap-10 py-12 md:grid-cols-5">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <LogoMark /> {site.name}
          </div>
          <p className="mt-3 max-w-xs text-sm text-slate-600">{site.tagline} {`₹${site.pricePerEmailInr}`} per email found. No result, no charge.</p>
          <address className="mt-4 text-sm not-italic text-slate-600">
            <a href={`mailto:${site.supportEmail}`} className="hover:text-slate-900">{site.supportEmail}</a>
            <br />
            {site.address}
          </address>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-semibold text-slate-900">{c.title}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map((l) => (
                <li key={l.href}><Link href={l.href} className="text-sm text-slate-600 hover:text-slate-900">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>Grievance Officer: {site.grievanceOfficer.name} · <a className="hover:text-slate-700" href={`mailto:${site.grievanceOfficer.email}`}>{site.grievanceOfficer.email}</a></p>
        </div>
      </div>
    </footer>
  );
}
