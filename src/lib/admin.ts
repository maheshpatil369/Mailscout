import "server-only";

/** Build a zero-filled daily series for the last `days` days from rows with a Date. */
export function dailySeries<T extends { createdAt: Date }>(rows: T[], days: number, keys: Record<string, (r: T) => boolean>) {
  const out: Record<string, number | string>[] = [];
  const index = new Map<string, Record<string, number | string>>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const k = d.toISOString().slice(0, 10);
    const row: Record<string, number | string> = { date: k };
    for (const key of Object.keys(keys)) row[key] = 0;
    out.push(row);
    index.set(k, row);
  }
  for (const r of rows) {
    const row = index.get(r.createdAt.toISOString().slice(0, 10));
    if (!row) continue;
    for (const [key, fn] of Object.entries(keys)) if (fn(r)) row[key] = (row[key] as number) + 1;
  }
  return out;
}
