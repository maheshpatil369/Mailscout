/**
 * Central brand + copy config. Change BRAND NAME here only.
 * Anything marked `placeholder: true` is NOT real data, replace before launch.
 */
export const site = {
  name: "MailScout",
  tagline: "Find verified professional emails in seconds.",
  description:
    "MailScout finds and verifies professional email addresses from a name and company. ₹6 per email found. No result, no charge.",
  supportEmail: "support@example.com", // placeholder
  grievanceOfficer: {
    name: "[Grievance Officer Name]", // placeholder, required under DPDP Act
    email: "grievance@example.com", // placeholder
  },
  address: "[Registered business address], India", // placeholder
  pricePerEmailInr: 6,
  freeTriesDefault: 3,
  freeTriesMax: 10,
  logRetentionDays: 90,
  bulkMaxRows: 500,
  bulkRetentionDays: 30,
  /** Placeholder stats. Shown with a "sample figures" label in the UI. */
  stats: {
    placeholder: true,
    items: [
      { label: "Lookups run", value: "—" },
      { label: "Avg. lookup time", value: "~4s" },
      { label: "Price per found email", value: "₹6" },
    ],
  },
  nav: [
    { href: "/find", label: "Find Email" },
    { href: "/pricing", label: "Pricing" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ],
} as const;

export type CreditPack = { id: string; name: string; credits: number; pricePaise: number; note?: string };

/** Pay-as-you-go packs. ₹6 per credit base, small volume discount. */
export const creditPacks: CreditPack[] = [
  { id: "pack_50", name: "Starter", credits: 50, pricePaise: 50 * 600 },
  { id: "pack_200", name: "Growth", credits: 200, pricePaise: 200 * 575, note: "≈ ₹5.75 / email" },
  { id: "pack_1000", name: "Scale", credits: 1000, pricePaise: 1000 * 550, note: "≈ ₹5.50 / email" },
];

export type PlanDef = {
  id: "FREE" | "PAYG" | "PRO" | "BUSINESS";
  name: string;
  priceLabel: string;
  pricePaise: number;
  monthlyCredits: number;
  features: string[];
  comingSoon?: boolean;
};

export const plans: PlanDef[] = [
  {
    id: "FREE",
    name: "Free",
    priceLabel: "₹0",
    pricePaise: 0,
    monthlyCredits: 0,
    features: ["3 free lookups", "No signup needed", "Verified / Likely labels"],
  },
  {
    id: "PAYG",
    name: "Pay as you go",
    priceLabel: "₹6 / email",
    pricePaise: 0,
    monthlyCredits: 0,
    features: ["Buy credit packs", "Credits never expire", "Charged only when an email is found"],
  },
  {
    id: "PRO",
    name: "Pro",
    priceLabel: "₹1,999 / month",
    pricePaise: 199900,
    monthlyCredits: 500,
    features: [
      "500 credits every month (≈ ₹4 / email)",
      "Bulk CSV lookup (up to 500 rows)",
      "Saved lists & export",
      "Email re-verification",
    ],
  },
  {
    id: "BUSINESS",
    name: "Business",
    priceLabel: "Custom",
    pricePaise: 0,
    monthlyCredits: 0,
    features: ["API keys", "Team seats", "Priority support"],
    comingSoon: true,
  },
];
