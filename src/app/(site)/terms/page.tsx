import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="container-page max-w-3xl py-14 sm:py-20">
      <h1 className="text-3xl font-semibold">Terms of Service</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: [DATE] · [Placeholder. Have this reviewed by a lawyer before launch.]</p>
      <div className="prose-legal mt-6">
        <h2>1. The service</h2>
        <p>{site.name} suggests and verifies professional email addresses using public DNS records and SMTP checks. Results are probabilistic. "Verified" means the recipient's mail server accepted the address when we checked. It doesn't guarantee delivery or that the mailbox is monitored.</p>
        <h2>2. Acceptable use</h2>
        <ul>
          <li>Use results only for legitimate, lawful professional contact.</li>
          <li>Don't send spam or unsolicited bulk messages, and comply with applicable anti-spam and data protection laws.</li>
          <li>Don't try to get around free-trial limits, rate limits, or other technical restrictions (for example with VPNs, proxies, or automation).</li>
          <li>Don't resell results or build a competing database from them.</li>
        </ul>
        <h2>3. Credits and payments</h2>
        <p>One credit is used for each Verified or Likely result. Not found and Unverified results don't use credits. Credits are non-refundable except where the law requires it, and they don't expire while your account is active. Pro subscriptions renew monthly until you cancel.</p>
        <h2>4. Accounts</h2>
        <p>You're responsible for keeping your login secure. We may suspend accounts that break these terms.</p>
        <h2>5. Liability</h2>
        <p>The service is provided "as is". To the extent the law allows, our total liability is limited to the amount you paid us in the 3 months before the claim.</p>
        <h2>6. Governing law</h2>
        <p>These terms are governed by the laws of India. The courts at [City] have exclusive jurisdiction.</p>
        <h2>7. Contact</h2>
        <p><a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a></p>
      </div>
    </div>
  );
}
