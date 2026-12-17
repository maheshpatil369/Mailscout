import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="container-page max-w-3xl py-14 sm:py-20">
      <h1 className="text-3xl font-semibold sm:text-4xl">About {site.name}</h1>
      <div className="prose-legal mt-6">
        <p>[Placeholder copy] {site.name} helps sales, recruiting, and partnership teams reach the right person without guessing. We built it because most email finders charge you whether or not the address works.</p>
        <h2>How we work</h2>
        <ul>
          <li><strong>Pay for results.</strong> You're charged only when we return a Verified or Likely address.</li>
          <li><strong>Honest labels.</strong> If a mail server won't confirm a mailbox, we say so instead of guessing.</li>
          <li><strong>No scraping.</strong> We never fetch LinkedIn or other profile pages. We only read the name from the URL text you give us.</li>
          <li><strong>No email database.</strong> We check addresses live and don't build a shared database of people's emails.</li>
        </ul>
        <h2>Who's behind it</h2>
        <p>[Placeholder] Add your founding story, team, and registered company details here.</p>
      </div>
    </div>
  );
}
