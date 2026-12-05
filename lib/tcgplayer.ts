// Market prices from TCGplayer, via tcgcsv.com (a free daily mirror of TCGplayer's price data, refreshed ~20:00 UTC).
// Pokémon is TCGplayer category 3; each "group" is a set.
import { cardNumberOnly } from "./pricing";

const BASE = "https://tcgcsv.com/tcgplayer/3";
const TWELVE_HOURS = 60 * 60 * 12;

type Group = { groupId: number; name: string };
type Product = { productId: number; name: string; extendedData?: { name: string; value: string }[] };
type Price = { productId: number; marketPrice: number | null; midPrice: number | null; subTypeName: string };

async function get<T>(path: string): Promise<T[]> {
  const res = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(10000), next: { revalidate: TWELVE_HOURS } });
  if (!res.ok) throw new Error(`tcgcsv ${path} -> HTTP ${res.status}`);
  const body = (await res.json()) as { results?: T[] };
  return body.results ?? [];
}

/** Lowercase, "&" -> "and", drop TCGplayer's code prefixes ("SWSH07:", "SM -", "SV:") and a trailing "Base Set". */
export function setKey(name: string) {
  return name
    .toLowerCase()
    .replace(/é/g, "e")
    .replace(/^(swsh\d*|sv\d*|sm\d*|xy\d*|me\d*|bw\d*|dp\d*|hgss\d*)\s*[:\-–]\s*/, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const loose = (k: string) => k.replace(/\band\b/g, "").replace(/\bbase set\b/g, "").replace(/\s+/g, " ").trim();

/** Our set names that TCGplayer spells very differently. */
const ALIASES: Record<string, string[]> = {
  "Sun & Moon": ["SM Base Set"],
  XY: ["XY Base Set"],
  "151": ["SV: Scarlet & Violet 151"],
  "Black Bolt & White Flare": ["SV: Black Bolt", "SV: White Flare"],
};
/** Extra TCGplayer groups that hold part of a set's cards (e.g. Hidden Fates SV49 lives in "Shiny Vault"). */
const SUBSETS = ["shiny vault", "trainer gallery", "galarian gallery", "classic collection"];

/** The TCGplayer groups that hold a set's cards, best match first. `otherSets` stops "Base Set" matching "Base Set 2". */
export function matchGroups(setName: string, groups: Group[], otherSets: string[]) {
  const wanted = (ALIASES[setName] ?? [setName]).map(setKey);
  const others = new Set(otherSets.filter((s) => s !== setName).map((s) => loose(setKey(s))));
  const exact = groups.filter((g) => wanted.some((w) => setKey(g.name) === w || loose(setKey(g.name)) === loose(w)));
  const sub = groups.filter((g) => wanted.some((w) => SUBSETS.some((s) => setKey(g.name) === `${w} ${s}`)));
  const ends = exact.length ? [] : groups
    .filter((g) => wanted.some((w) => setKey(g.name).endsWith(` ${w}`)) && !others.has(loose(setKey(g.name))))
    .sort((a, b) => a.name.length - b.name.length);
  return [...exact, ...sub, ...ends].filter((g, i, all) => all.findIndex((x) => x.groupId === g.groupId) === i);
}

/** Which printing to quote when a card has several (e.g. Normal and Reverse Holofoil). */
const SUBTYPE_ORDER = ["Holofoil", "Unlimited Holofoil", "Normal", "Unlimited", "1st Edition Holofoil", "1st Edition Normal", "1st Edition", "Reverse Holofoil"];

export function pickPrice(prices: Price[]) {
  const usable = prices.filter((p) => (p.marketPrice ?? p.midPrice ?? 0) > 0);
  usable.sort((a, b) => rank(a.subTypeName) - rank(b.subTypeName));
  const best = usable[0];
  return best ? { market: (best.marketPrice ?? best.midPrice)!, subType: best.subTypeName, holo: /holo/i.test(best.subTypeName) } : null;
}
const rank = (s: string) => { const i = SUBTYPE_ORDER.indexOf(s); return i === -1 ? 50 : i; };

const productNumber = (p: Product) => p.extendedData?.find((d) => d.name === "Number")?.value ?? "";

export type LookupResult =
  | { found: true; name: string; market: number; subType: string; holo: boolean; group: string }
  | { found: false; reason: "set-not-found" | "card-not-found" | "no-price" | "unavailable"; detail?: string; groups?: string[] };

export async function lookupMarketPrice(setName: string, number: string, allSetNames: string[]): Promise<LookupResult> {
  const num = cardNumberOnly(number).toLowerCase();
  let groups: Group[];
  try { groups = await get<Group>("/groups"); } catch (e) { return { found: false, reason: "unavailable", detail: String(e) }; }
  const candidates = matchGroups(setName, groups, allSetNames);
  if (!candidates.length) return { found: false, reason: "set-not-found" };

  for (const g of candidates.slice(0, 4)) {
    let products: Product[], prices: Price[];
    try {
      [products, prices] = await Promise.all([get<Product>(`/${g.groupId}/products`), get<Price>(`/${g.groupId}/prices`)]);
    } catch (e) { return { found: false, reason: "unavailable", detail: String(e), groups: candidates.map((c) => c.name) }; }
    const matches = products.filter((p) => cardNumberOnly(productNumber(p)).toLowerCase() === num);
    for (const p of matches) {
      const price = pickPrice(prices.filter((x) => x.productId === p.productId));
      if (price) return { found: true, name: p.name, ...price, group: g.name };
    }
    if (matches.length) return { found: false, reason: "no-price", groups: candidates.map((c) => c.name) };
  }
  return { found: false, reason: "card-not-found", groups: candidates.map((c) => c.name) };
}
