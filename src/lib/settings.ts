import "server-only";
import { db } from "./db";
import { site } from "@/config/site";

export type AppSettings = {
  freeTriesDefault: number;
  searchesEnabled: boolean;
  maintenanceMessage: string;
};

const defaults: AppSettings = {
  freeTriesDefault: site.freeTriesDefault,
  searchesEnabled: true,
  maintenanceMessage: "",
};

let cache: { at: number; value: AppSettings } | null = null;

export async function getSettings(): Promise<AppSettings> {
  if (cache && Date.now() - cache.at < 15_000) return cache.value;
  const rows = await db.setting.findMany();
  const value = { ...defaults };
  for (const r of rows) {
    try {
      (value as Record<string, unknown>)[r.key] = JSON.parse(r.value);
    } catch {
      /* ignore bad rows */
    }
  }
  cache = { at: Date.now(), value };
  return value;
}

export async function updateSettings(patch: Partial<AppSettings>) {
  for (const [key, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    await db.setting.upsert({ where: { key }, create: { key, value: JSON.stringify(v) }, update: { value: JSON.stringify(v) } });
  }
  cache = null;
  return getSettings();
}
