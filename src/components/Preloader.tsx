"use client";
import { useEffect, useState } from "react";
import { LogoMark } from "./layout/Logo";

/** Branded preloader shown once per browser session on first load. */
export function Preloader() {
  const [show, setShow] = useState(true);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("ms_loaded")) {
      setShow(false);
      return;
    }
    sessionStorage.setItem("ms_loaded", "1");
    const t1 = setTimeout(() => setFade(true), 450);
    const t2 = setTimeout(() => setShow(false), 750);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  if (!show) return null;
  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center bg-white transition-opacity duration-300 ${fade ? "opacity-0" : "opacity-100"}`} role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <LogoMark className="h-12 w-12 animate-pulse" />
        <div className="h-1 w-24 overflow-hidden rounded-full bg-brand-100">
          <div className="h-full w-1/2 animate-[pulse_1s_ease-in-out_infinite] rounded-full bg-brand-500" />
        </div>
      </div>
    </div>
  );
}
