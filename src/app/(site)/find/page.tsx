import type { Metadata } from "next";
import { FinderTool } from "@/components/finder/FinderTool";

export const metadata: Metadata = { title: "Find an email" };

export default function FindPage() {
  return (
    <div className="bg-slate-50/60">
      <div className="container-page max-w-3xl py-10 sm:py-14">
        <h1 className="text-2xl font-semibold sm:text-3xl">Find an email</h1>
        <p className="mt-2 text-slate-600">Use a LinkedIn link, a handle, or a name and company domain.</p>
        <div className="mt-8">
          <FinderTool />
        </div>
        <p className="mt-6 text-xs text-slate-500">
          Use found emails responsibly and only for legitimate professional contact. By searching you agree to our <a href="/terms" className="underline">Terms</a>. We log your IP address and a cookie to enforce free-trial limits (<a href="/privacy" className="underline">Privacy Policy</a>).
        </p>
      </div>
    </div>
  );
}
