import { forwardRef, useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const inputCls =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50";

type Common = { label?: string; hint?: string; error?: string };

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Common>(function Input(
  { label, hint, error, className, id, ...rest },
  ref,
) {
  const gen = useId();
  const fid = id ?? gen;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={fid} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={fid}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        className={cn(inputCls, error && "border-red-400 focus:border-red-500 focus:ring-red-500/20")}
        {...rest}
      />
      {error ? (
        <p id={`${fid}-err`} className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p id={`${fid}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
});

export function Textarea({ label, error, className, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & Common) {
  const gen = useId();
  const fid = id ?? gen;
  return (
    <div className={className}>
      {label && <label htmlFor={fid} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <textarea id={fid} aria-invalid={!!error || undefined} className={cn(inputCls, "min-h-[120px]")} {...rest} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Select({ label, error, className, id, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & Common) {
  const gen = useId();
  const fid = id ?? gen;
  return (
    <div className={className}>
      {label && <label htmlFor={fid} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <select id={fid} className={inputCls} {...rest}>{children}</select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
