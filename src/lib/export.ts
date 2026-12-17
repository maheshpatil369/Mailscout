import "server-only";
import * as XLSX from "xlsx";

/** Neutralise spreadsheet formula injection (=, +, -, @ at cell start). */
function safe(v: unknown) {
  const s = v === null || v === undefined ? "" : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export function toCsv(rows: Record<string, unknown>[], headers: string[]) {
  const esc = (v: unknown) => {
    const s = safe(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\r\n");
}

export function fileResponse(rows: Record<string, unknown>[], headers: string[], baseName: string, format: string) {
  const name = baseName.replace(/[^a-z0-9_-]+/gi, "_").slice(0, 60) || "export";
  if (format === "xlsx") {
    const ws = XLSX.utils.json_to_sheet(rows.map((r) => Object.fromEntries(headers.map((h) => [h, safe(r[h])]))), { header: headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Results");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${name}.xlsx"` },
    });
  }
  return new Response("\uFEFF" + toCsv(rows, headers), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` },
  });
}
