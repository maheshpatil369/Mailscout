import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="container-page flex flex-1 flex-col items-center justify-center py-20 text-center">
        <p className="text-sm font-semibold text-brand-600">404</p>
        <h1 className="mt-2 text-3xl font-semibold">Page not found</h1>
        <p className="mt-2 text-slate-600">The page you're looking for doesn't exist or was moved.</p>
        <div className="mt-6 flex gap-3">
          <Link href="/" className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">Go home</Link>
          <Link href="/find" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">Find an email</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
