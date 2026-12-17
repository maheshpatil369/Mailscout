"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** Validated palette (light surface): paid = brand-600, free = sky-600. */
export const SERIES = { primary: "#EA580C", paid: "#EA580C", free: "#0284C7" };
const axis = { stroke: "#94a3b8", fontSize: 12, tickLine: false, axisLine: false } as const;
const shortDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-card">
      <p className="mb-1 font-medium text-slate-900">{label && shortDate(label)}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-slate-700">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
          {p.name}: <span className="font-medium text-slate-900">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({ data, dataKey, name, height = 240 }: { data: Record<string, unknown>[]; dataKey: string; name: string; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={`${name} per day`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={`g-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SERIES.primary} stopOpacity={0.18} />
              <stop offset="100%" stopColor={SERIES.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={24} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip content={<TooltipBox />} cursor={{ stroke: "#cbd5e1" }} />
          <Area type="monotone" dataKey={dataKey} name={name} stroke={SERIES.primary} strokeWidth={2} fill={`url(#g-${dataKey})`} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FreePaidChart({ data, height = 240 }: { data: Record<string, unknown>[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label="Free versus paid charged searches per day">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="20%">
          <CartesianGrid stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={24} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip content={<TooltipBox />} cursor={{ fill: "#f8fafc" }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: "#475569" }} />
          <Bar dataKey="free" name="Free tries" stackId="a" fill={SERIES.free} stroke="#fff" strokeWidth={1} />
          <Bar dataKey="paid" name="Paid credits" stackId="a" fill={SERIES.paid} stroke="#fff" strokeWidth={1} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
