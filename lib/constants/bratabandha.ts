/**
 * Samuhik Brata-Bandha (Ketaa Pooja) and Ihi, 2027.
 *
 * Date, venue, time and contacts are from the chapter's 2027 flyer. The flyer
 * prints "March 10th, 2027" in the headline and "May 10th, 2027 (Wednesday)"
 * in the details; March 10, 2027 is the Wednesday, and the owner confirmed it.
 *
 * Fees are the same as the previous year, as given by the owner.
 */
export const BRATABANDHA_EVENT = {
  name: "Ihi & Ketaa Pooja",
  longName: "Samuhik Brata-Bandha (Ketaa Pooja) & Ihi",
  nepaliTitle: "सामूहिक ब्रत-बन्ध (केयता पूजा) तथा इहि कार्यक्रम",
  tagline: "A collective Brata-Bandha (Ketaa Pooja) and Ihi ceremony for Newah children.",
  date: "Wednesday, March 10, 2027",
  schedule: "10:00 AM to 4:00 PM",
  venue: "Nepali Community Center",
  city: "369 Chesley Ave, Richmond, CA 94801",
} as const;

/**
 * Written on every Stripe payment so a charge in the dashboard, on the
 * receipt and on the card statement reads as this event and nothing else.
 */
export const BRATABANDHA_STRIPE_LABEL = "Ihi & Ketaa Pooja (Brata-Bandha) 2027, March 10, 2027";

export type Ceremony = "ihi" | "ketaa";

export const CEREMONY_LABEL: Record<Ceremony, string> = {
  ihi: "Ihi Pooja",
  ketaa: "Ketaa Pooja (Brata-Bandha)",
};

/** Online registration covers one or two participants from one household. */
export const BRATABANDHA_MAX_PARTICIPANTS = 2;

/**
 * Household package price in cents, or null for a combination the chapter has
 * not priced (none, or more than two). Every package includes the parents.
 *
 *   1 Ihi $800 · 2 Ihi $1,400 · 1 Ketaa $900 · 2 Ketaa $1,600 · 1 Ihi + 1 Ketaa $1,500
 */
export function packageCents(ihi: number, ketaa: number): number | null {
  const key = `${ihi}:${ketaa}`;
  const table: Record<string, number> = {
    "1:0": 80000,
    "2:0": 140000,
    "0:1": 90000,
    "0:2": 160000,
    "1:1": 150000,
  };
  return table[key] ?? null;
}

/** Extra guests pay at the door; online registration only counts them. */
export const BRATABANDHA_GUEST_PRICE_DOLLARS = 40;
export const BRATABANDHA_GUEST_FREE_UNDER = 10;
export const BRATABANDHA_MAX_GUESTS = 20;

export const BRATABANDHA_FEES = [
  { label: "Ihi Pooja, 1 participant", price: "$800" },
  { label: "Ihi Pooja, 2 participants (same household)", price: "$1,400" },
  { label: "Ketaa Pooja (Brata-Bandha), 1 participant", price: "$900" },
  { label: "Ketaa Pooja (Brata-Bandha), 2 participants (same household)", price: "$1,600" },
  { label: "1 Ihi + 1 Ketaa Pooja (same household)", price: "$1,500" },
] as const;

/** From the 2027 flyer. */
export const BRATABANDHA_CONTACTS = [
  { name: "Madan Maharjan", phone: "707-360-7347" },
  { name: "Deben Shrestha", phone: "707-508-9814" },
  { name: "Buddha Maharjan", phone: "707-318-6713" },
  { name: "Gita Dangol", phone: "415-730-2763" },
  { name: "Gauri Manandhar", phone: "415-818-7679" },
  { name: "Roshan Joshi", phone: "707-849-2660" },
  { name: "Rajendra Shrestha", phone: "707-703-2535" },
  { name: "Suraj Krishna Mali", phone: "707-540-5540" },
] as const;
