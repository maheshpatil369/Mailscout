import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="container-page max-w-3xl py-14 sm:py-20">
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: [DATE] · [Placeholder. Have this reviewed by a lawyer before launch.]</p>
      <div className="prose-legal mt-6">
        <p>This policy explains how {site.name} ("we", "us") processes personal data under India's Digital Personal Data Protection Act, 2023 (DPDP Act) and other applicable law.</p>

        <h2>1. Data we collect</h2>
        <h3>When you use the tool without an account</h3>
        <ul>
          <li><strong>IP address.</strong> Used to enforce the free-trial limit, prevent abuse, and rate-limit requests.</li>
          <li><strong>Browser cookie.</strong> A signed, HTTP-only cookie (<code>ms_vid</code>) holding a random visitor ID, used as a second check on the free-trial limit.</li>
          <li><strong>Search details.</strong> The first name, last name, and company domain you enter, the result status (for example "Verified"), and a timestamp.</li>
          <li><strong>Device information.</strong> Your browser user-agent string.</li>
        </ul>
        <h3>When you create an account</h3>
        <ul>
          <li>Your name, email address, and a hashed password. We never store your password in plain text.</li>
          <li>Purchase history and credit balance. We don't store card details. Payments will be handled by our payment processor.</li>
          <li>Login events (time, IP address, user-agent) for security.</li>
        </ul>
        <h3>About the people you search for</h3>
        <p>We don't keep a database of email addresses. Email addresses found by single lookups aren't stored in our search logs. If you use Pro features (saved lists or bulk lookups), the results are stored in your account so you can access them, and you can delete them at any time. Bulk results are deleted automatically after {site.bulkRetentionDays} days.</p>

        <h2>2. Why we process it</h2>
        <ul>
          <li>To provide the service and enforce usage limits (legitimate use / performance of contract).</li>
          <li>To prevent fraud and abuse and to keep the service secure.</li>
          <li>To process payments and keep accounting records (legal obligation).</li>
        </ul>

        <h2>3. Retention</h2>
        <ul>
          <li>IP addresses, visitor cookies, and search logs: <strong>{site.logRetentionDays} days</strong>, then deleted.</li>
          <li>Click-tracking records: {site.logRetentionDays} days.</li>
          <li>Account data: for as long as your account is active. Deleted within 30 days of account deletion, except where the law requires us to keep it (for example invoices).</li>
        </ul>

        <h2>4. Cookies</h2>
        <p>We use only essential cookies: <code>ms_session</code> (keeps you logged in) and <code>ms_vid</code> (enforces the free-trial limit). We don't use advertising cookies.</p>

        <h2>5. Sharing</h2>
        <p>We don't sell personal data. We share it only with service providers who help us run {site.name} (hosting, database, and payment processing), under contract, or when the law requires us to.</p>

        <h2>6. Your rights</h2>
        <p>Under the DPDP Act you can ask to access, correct, or erase your personal data, withdraw consent, and nominate someone to exercise these rights for you. If you think your email address was surfaced by our service, you can ask us to block it. Use our <Link href="/data-removal">Data Removal Request form</Link>.</p>

        <h2>7. Grievance Officer</h2>
        <p>{site.grievanceOfficer.name}, <a href={`mailto:${site.grievanceOfficer.email}`}>{site.grievanceOfficer.email}</a>, {site.address}. We'll acknowledge your grievance within 48 hours and aim to resolve it within 30 days. If you're not satisfied, you can complain to the Data Protection Board of India.</p>

        <h2>8. Changes</h2>
        <p>We'll post any changes here and update the date above.</p>
      </div>
    </div>
  );
}
