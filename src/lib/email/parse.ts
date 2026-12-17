/** Shared (client + server). Parses a name from LinkedIn URL TEXT only, no fetching. */

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

function looksLikeId(part: string) {
  // LinkedIn suffixes: "123", "a1b2c3", "12ab34cd5"
  return /\d/.test(part) || (/^[a-f0-9]{6,}$/i.test(part) && !/^[a-z]+$/i.test(part));
}

export function nameFromSlug(raw: string): { firstName: string; lastName: string } {
  let slug = raw.trim();
  try {
    slug = decodeURIComponent(slug);
  } catch {
    /* keep raw */
  }
  slug = slug.replace(/^@/, "").replace(/[_.]+/g, "-");
  const parts = slug
    .split("-")
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !looksLikeId(p))
    .filter((p) => !/^(mba|phd|cpa|pmp|dr|mr|ms|mrs)$/i.test(p));
  if (parts.length === 0) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: cap(parts[0]), lastName: "" };
  return { firstName: cap(parts[0]), lastName: cap(parts[parts.length - 1]) };
}

export function parseLinkedInUrl(input: string): { slug: string; firstName: string; lastName: string } | null {
  const s = input.trim();
  const m = s.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([^/?#\s]+)/i);
  if (!m) return null;
  return { slug: m[1], ...nameFromSlug(m[1]) };
}

export function parseHandle(input: string): { slug: string; firstName: string; lastName: string } | null {
  const fromUrl = parseLinkedInUrl(input);
  if (fromUrl) return fromUrl;
  const h = input.trim().replace(/^@/, "");
  if (!/^[\p{L}0-9._-]{2,100}$/u.test(h)) return null;
  return { slug: h, ...nameFromSlug(h) };
}

/** Returns a bare domain, or null if it's a company name (no dot). */
export function normalizeDomain(input: string): string | null {
  let d = input.trim().toLowerCase();
  if (!d) return null;
  d = d.replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0].split("@").pop()!;
  d = d.replace(/:\d+$/, "");
  if (!d.includes(".")) return null;
  if (!/^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d)) return null;
  return d;
}
