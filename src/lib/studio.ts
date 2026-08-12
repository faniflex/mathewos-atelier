export const ARTIST_NAME = "Mathewos Atelier";
export const ARTIST_TAGLINE = "Painter of weather, water and slow light";

export const CATEGORIES = ["Landscape", "Abstract", "Portrait", "Still Life"] as const;
export const MEDIUMS = ["Oil", "Acrylic", "Watercolour", "Mixed Media"] as const;

export const ARTWORK_STATUSES = ["available", "reserved", "sold"] as const;
export const VISIBILITIES = ["public", "private"] as const;

export const COMMISSION_STAGES = [
  "pending_quote",
  "quoted",
  "deposit_paid",
  "sketching",
  "painting",
  "drying",
  "ready_to_ship",
  "delivered",
  "cancelled",
] as const;

export const ORDER_STATUSES = [
  "pending",
  "paid",
  "packing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const LABELS: Record<string, string> = {
  pending_quote: "Pending quote",
  quoted: "Quote sent",
  deposit_paid: "Deposit paid",
  sketching: "Sketching",
  painting: "Painting",
  drying: "Drying",
  ready_to_ship: "Ready to ship",
  delivered: "Delivered",
  cancelled: "Cancelled",
  pending: "Awaiting payment",
  paid: "Paid",
  packing: "Packing",
  shipped: "Shipped",
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  public: "Public",
  private: "Private link",
};

export function label(value: string | null | undefined) {
  if (!value) return "—";
  return LABELS[value] ?? value;
}

export function money(amount: number | null | undefined, currency = "ETB") {
  if (amount === null || amount === undefined) return "Price on request";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function dims(w: number | null, h: number | null) {
  if (!w || !h) return null;
  return `${w} × ${h} cm`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
/* ---- Commission ordering ---- */

export const ORDER_TYPES = ["Drawing", "Painting"] as const;
export const PAPER_SIZES = ["A1", "A2", "A3", "A4"] as const;
export const PAINTING_TYPES = [
  "Watercolour",
  "Acrylic paint",
  "Oil paint",
  "Wall art",
] as const;

export type OrderType = (typeof ORDER_TYPES)[number];
export type PaintingType = (typeof PAINTING_TYPES)[number];

/** Painting types priced per square metre (all except watercolour). */
export const SQM_RATES = [
  { key: "acrylic_sqm", label: "Acrylic paint — per m²", type: "Acrylic paint" },
  { key: "oil_sqm", label: "Oil paint — per m²", type: "Oil paint" },
  { key: "wall_art_sqm", label: "Wall art — per m²", type: "Wall art" },
] as const;

/** Fixed prices per paper size for drawing and watercolour. */
export const SHEET_RATES = [
  { key: "drawing_a1", label: "Drawing — A1", group: "Drawing", size: "A1" },
  { key: "drawing_a2", label: "Drawing — A2", group: "Drawing", size: "A2" },
  { key: "drawing_a3", label: "Drawing — A3", group: "Drawing", size: "A3" },
  { key: "drawing_a4", label: "Drawing — A4", group: "Drawing", size: "A4" },
  { key: "watercolor_a1", label: "Watercolour — A1", group: "Watercolour", size: "A1" },
  { key: "watercolor_a2", label: "Watercolour — A2", group: "Watercolour", size: "A2" },
  { key: "watercolor_a3", label: "Watercolour — A3", group: "Watercolour", size: "A3" },
  { key: "watercolor_a4", label: "Watercolour — A4", group: "Watercolour", size: "A4" },
] as const;

export function sheetRateKey(group: "Drawing" | "Watercolour", size: string) {
  return `${group === "Drawing" ? "drawing" : "watercolor"}_${size.toLowerCase()}`;
}

export function sqmRateKey(type: string) {
  return SQM_RATES.find((r) => r.type === type)?.key ?? null;
}

/** Parses "120*90" or "120 x 90" (cm) into square metres. */
export function parseSizeToSqm(input: string) {
  const match = input.match(/(\d+(?:[.,]\d+)?)\s*[x*×]\s*(\d+(?:[.,]\d+)?)/i);
  if (!match) return null;
  const w = Number(match[1].replace(",", "."));
  const h = Number(match[2].replace(",", "."));
  if (!w || !h) return null;
  return (w * h) / 10000;
}

/* ---- Contact ---- */

export const SOCIALS = {
  phone: { handle: "+251 936 580 426", url: "tel:+251936580426" },
  telegram: { handle: "@Matthew_Atelier", url: "https://t.me/Matthew_Atelier" },
  instagram: {
    handle: "@matthew_atelier",
    url: "https://www.instagram.com/matthew_atelier?igsh=MWxqeWo1aTZtZW55Zg==",
  },
  tiktok: { handle: "@matthew_atelier", url: "https://www.tiktok.com/@matthew_atelier" },
} as const;
