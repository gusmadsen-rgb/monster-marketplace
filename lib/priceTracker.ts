// Card market prices from PokemonPriceTracker (TCGplayer market data). Needs PRICE_API_KEY (server only).
// Strategy: find the exact set (their set ids are TCGplayer group ids), then the card number inside that set.
import { cardNumberOnly } from "./pricing";
import { matchGroups } from "./tcgplayer";

const API = "https://www.pokemonpricetracker.com/api/v2";
const TWELVE_HOURS = 60 * 60 * 12;
const ONE_DAY = 60 * 60 * 24;

type Json = Record<string, unknown>;

export type LookupResult =
  | { found: true; name: string; market: number; holo: boolean; set: string }
  | { found: false; reason: "need-name" | "set-not-found" | "card-not-found" | "no-price" | "unavailable" | "not-configured"; detail?: string };

const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const num = (v: unknown) => (typeof v === "number" && v > 0 ? v : typeof v === "string" && Number(v) > 0 ? Number(v) : null);

/** Accepts { data: [...] }, { data: {...} } or a bare list. */
function rowsFrom(body: unknown): Json[] {
  const b = body as Json;
  const d = (b && typeof b === "object" && "data" in b ? b.data : body) as unknown;
  if (Array.isArray(d)) return d as Json[];
  if (d && typeof d === "object") return [d as Json];
  return [];
}

// Field names as seen in real responses: cardNumber "99/149", setName "SM Base Set", setId 1863, prices.market, prices.primaryPrinting.
const cardNumber = (c: Json) => str(c.cardNumber ?? c.number);
const cardSet = (c: Json) => str(c.setName ?? (c.set as Json | undefined)?.name);
const prices = (c: Json) => (c.prices ?? {}) as Json;
const marketPrice = (c: Json) => num(prices(c).market) ?? num(prices(c).marketPrice) ?? null;
const isHolo = (c: Json) => /holo/i.test(str(prices(c).primaryPrinting) + " " + str(c.rarity));
const setRowName = (s: Json) => str(s.name ?? s.setName);
// Cards carry the numeric TCGplayer set id (e.g. 604 = Base Set), so prefer tcgPlayerNumericId over the "base-set" slug.
const setRowId = (s: Json) => str(s.tcgPlayerNumericId ?? s.groupId ?? s.setId ?? s.tcgPlayerId ?? s.id);

type Call = { status: number; body: unknown; credits: Record<string, string> };

async function call(path: string, params: Record<string, string>, revalidate = TWELVE_HOURS): Promise<Call> {
  const url = `${API}${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.PRICE_API_KEY}`, Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
    next: { revalidate }, // remember answers so repeat lookups don't use up the daily allowance
  });
  const credits: Record<string, string> = {};
  res.headers.forEach((v, k) => { if (/credit|ratelimit|remaining|limit/i.test(k)) credits[k] = v; });
  const body = res.ok ? await res.json().catch(() => null) : await res.text().catch(() => "");
  return { status: res.status, body, credits };
}

function refused(c: Call): LookupResult | null {
  if (c.status === 401 || c.status === 403) return { found: false, reason: "unavailable", detail: `Price service refused the API key (HTTP ${c.status}). Check PRICE_API_KEY in Vercel.` };
  if (c.status === 429) return { found: false, reason: "unavailable", detail: "Daily price lookup limit reached (HTTP 429). Try again tomorrow." };
  return null;
}

export async function lookupPrice(setName: string, number: string, cardName: string, allSetNames: string[], debug = false) {
  if (!process.env.PRICE_API_KEY) return { found: false, reason: "not-configured" } as LookupResult;
  if (cardName.trim().length < 2) return { found: false, reason: "need-name" } as LookupResult;
  const wanted = cardNumberOnly(number).toLowerCase();
  const log: Json[] = [];
  const done = (r: LookupResult) => (debug ? { ...r, log } : r);
  const note = (step: string, c: Call, rows: Json[], show: (r: Json) => string) =>
    debug && log.push({ step, status: c.status, credits: c.credits, count: rows.length, first: rows.slice(0, 5).map(show), raw: typeof c.body === "string" ? c.body.slice(0, 300) : undefined });

  // 1. Find the set's id. The full set list changes rarely, so it's remembered for a day.
  let setsCall: Call;
  try { setsCall = await call("/sets", { limit: "1000" }, ONE_DAY); } catch (e) { return done({ found: false, reason: "unavailable", detail: String(e) }); }
  const sets = rowsFrom(setsCall.body);
  note("sets", setsCall, sets, (s) => `${setRowId(s)} ${setRowName(s)}`);
  const bad = refused(setsCall);
  if (bad) return done(bad);
  const candidates = matchGroups(setName, sets.map((s, i) => ({ groupId: i, name: setRowName(s) })), allSetNames)
    .map((g) => sets[g.groupId]).filter((s) => setRowId(s)).slice(0, 3);
  if (debug) log.push({ step: "matched sets", sets: candidates.map((s) => `${setRowId(s)} ${setRowName(s)}`), record: candidates[0] });
  if (!candidates.length) return done({ found: false, reason: sets.length ? "set-not-found" : "unavailable", detail: sets.length ? undefined : "Set list came back empty." });

  // 2. Search the set by card name (their search matches names, not numbers), then check the number ourselves.
  // Each request costs its `limit` in credits, so keep it small.
  const fullName = cardName.trim().replace(/\s+/g, " ").slice(0, 60);
  const firstWord = fullName.split(" ")[0];
  for (const s of candidates) {
    const searches = [...new Set([fullName, firstWord])].filter((q) => q.length >= 2);
    const tries: Record<string, string>[] = searches.map((q) => ({ setId: setRowId(s), search: q, limit: "6" }));
    const inSet = (r: Json) => str(r.setId) === setRowId(s) || cardSet(r) === setRowName(s);
    for (const params of tries) {
      let c: Call;
      try { c = await call("/cards", params); } catch (e) { return done({ found: false, reason: "unavailable", detail: String(e) }); }
      const rows = rowsFrom(c.body);
      note(`cards ${JSON.stringify(params)}`, c, rows, (r) => `${cardNumber(r)} ${str(r.name)} [${cardSet(r)}] $${marketPrice(r) ?? "-"}`);
      const stop = refused(c);
      if (stop) return done(stop);
      const hits = rows.filter((r) => inSet(r) && cardNumberOnly(cardNumber(r)).toLowerCase() === wanted);
      const priced = hits.find((r) => marketPrice(r));
      if (priced) return done({ found: true, name: str(priced.name), market: marketPrice(priced)!, holo: isHolo(priced), set: cardSet(priced) });
      if (hits.length) return done({ found: false, reason: "no-price" });
    }
  }
  return done({ found: false, reason: "card-not-found" });
}
