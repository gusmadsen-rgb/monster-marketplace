// Card market prices from PokemonPriceTracker (TCGplayer market data). Needs PRICE_API_KEY (server only).
import { cardNumberOnly } from "./pricing";
import { matchGroups } from "./tcgplayer";

const API = "https://www.pokemonpricetracker.com/api/v2/cards";
const TWELVE_HOURS = 60 * 60 * 12;

type Json = Record<string, unknown>;

export type LookupResult =
  | { found: true; name: string; market: number; holo: boolean; set: string }
  | { found: false; reason: "set-not-found" | "card-not-found" | "no-price" | "unavailable" | "not-configured"; detail?: string };

const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const num = (v: unknown) => (typeof v === "number" && v > 0 ? v : typeof v === "string" && Number(v) > 0 ? Number(v) : null);

/** The guides show a few shapes ({ data: [...] }, { data: {...} }, or a bare list); accept any of them. */
function cardsFrom(body: unknown): Json[] {
  const b = body as Json;
  const d = (b && typeof b === "object" && "data" in b ? b.data : body) as unknown;
  if (Array.isArray(d)) return d as Json[];
  if (d && typeof d === "object") return [d as Json];
  return [];
}

const cardNumber = (c: Json) => str(c.cardNumber ?? c.number ?? c.card_number);
const cardSet = (c: Json) => str(c.setName ?? c.set_name ?? (c.set as Json | undefined)?.name ?? c.set);
const marketPrice = (c: Json) => {
  const p = (c.prices ?? {}) as Json;
  return num(p.market) ?? num(p.marketPrice) ?? num(c.marketPrice) ?? num(p.mid) ?? null;
};

async function query(params: Record<string, string>) {
  const key = process.env.PRICE_API_KEY;
  const url = `${API}?${new URLSearchParams({ limit: "25", ...params })}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    next: { revalidate: TWELVE_HOURS }, // remember each answer for 12 hours to save daily lookups
  });
  const body = res.ok ? await res.json() : await res.text();
  return { status: res.status, body };
}

export async function lookupPrice(setName: string, number: string, allSetNames: string[], debug = false) {
  if (!process.env.PRICE_API_KEY) return { found: false, reason: "not-configured" } as LookupResult;
  const wanted = cardNumberOnly(number).toLowerCase();
  const attempts: Record<string, string>[] = [{ setName, search: wanted }, { search: `${setName} ${wanted}` }];
  const log: unknown[] = [];

  for (const params of attempts) {
    let r: Awaited<ReturnType<typeof query>>;
    try { r = await query(params); } catch (e) { return { found: false, reason: "unavailable", detail: String(e) } as LookupResult; }
    if (debug) log.push({ params, status: r.status, sample: JSON.stringify(cardsFrom(r.body).slice(0, 2) || r.body).slice(0, 4000), raw: typeof r.body === "string" ? r.body.slice(0, 500) : undefined });
    if (r.status === 401 || r.status === 403) return { found: false, reason: "unavailable", detail: `Price service refused the API key (HTTP ${r.status}). Check PRICE_API_KEY in Vercel.`, ...(debug ? { log } : {}) };
    if (r.status === 429) return { found: false, reason: "unavailable", detail: "Daily price lookup limit reached (HTTP 429).", ...(debug ? { log } : {}) };
    if (r.status >= 400) continue;

    const cards = cardsFrom(r.body).filter((c) => cardNumberOnly(cardNumber(c)).toLowerCase() === wanted);
    // Make sure it's the right set (TCGplayer-style names like "SWSH07: Evolving Skies" are fine).
    const inSet = cards.filter((c) => matchGroups(setName, [{ groupId: 0, name: cardSet(c) }], allSetNames).length > 0);
    for (const c of inSet.length ? inSet : []) {
      const market = marketPrice(c);
      if (market) {
        return { found: true, name: str(c.name), market, holo: /holo/i.test(str(c.rarity) + str(c.printing) + str(c.variant)), set: cardSet(c), ...(debug ? { log } : {}) } as LookupResult;
      }
    }
    if (inSet.length) return { found: false, reason: "no-price", ...(debug ? { log } : {}) } as LookupResult;
  }
  return { found: false, reason: "card-not-found", ...(debug ? { log } : {}) } as LookupResult;
}
