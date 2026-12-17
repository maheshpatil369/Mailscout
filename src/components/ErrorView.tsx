"use client";
import { useEffect } from "react";
import { Button, LinkButton } from "./ui/Button";

export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    fetch("/api/errors/client", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: (error.message || "Unknown error").slice(0, 1000), stack: error.stack?.slice(0, 5000), path: window.location.pathname.slice(0, 300) }),
    }).catch(() => {});
  }, [error]);
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-sm font-semibold text-brand-600">Something went wrong</p>
      <h1 className="mt-2 text-2xl font-semibold">We hit an unexpected error</h1>
      <p className="mt-2 max-w-md text-slate-600">It's been logged and we'll look into it. You can try again, or head back home.</p>
      {error.digest && <p className="mt-2 text-xs text-slate-400">Ref: {error.digest}</p>}
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <LinkButton href="/" variant="secondary">Go home</LinkButton>
      </div>
    </div>
  );
}
