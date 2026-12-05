import { NextResponse, type NextRequest } from "next/server";
import { apiSetName, cardNumberOnly, pickMarketPrice } from "@/lib/pricing";

// Looks up a card's current market price (TCGplayer, ungraded Near Mint) from the free Pokémon TCG API.
// Optional: set POKEMONTCG_API_KEY in Vercel for higher rate limits.
const API = "https://api.pokemontcg.io/v2/cards";

type ApiCard = {
  name: string;
  number: string;
  set: { name: string };
  tcgplayer?: { url?: string; updatedAt?: string; prices?: Record<string, { market?: number | null; mid?: number | null }> };
};

export async function GET(req: NextRequest) {
  const setName = req.nextUrl.searchParams.get("set")?.trim() ?? "";
  const number = cardNumberOnly(req.nextUrl.searchParams.get("number") ?? "");
  if (!setName || !/^[A-Za-z0-9-]{1,10}$/.test(number)) return NextResponse.json({ found: false, reason: "need-details" });

  const q = `set.name:"${apiSetName(setName).replace(/"/g, "")}" number:"${number}"`;
  const headers: Record<string, string> = {};
  if (process.env.POKEMONTCG_API_KEY) headers["X-Api-Key"] = process.env.POKEMONTCG_API_KEY;

  try {
    const res = await fetch(`${API}?q=${encodeURIComponent(q)}&pageSize=5&select=name,number,set,tcgplayer`, {
      headers,
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 * 60 * 12 }, // prices refresh about twice a day
    });
    if (!res.ok) return NextResponse.json({ found: false, reason: "unavailable" });
    const { data } = (await res.json()) as { data: ApiCard[] };
    const card = data?.find((c) => c.number.toLowerCase() === number.toLowerCase()) ?? data?.[0];
    if (!card) return NextResponse.json({ found: false, reason: "not-found" });
    const price = pickMarketPrice(card.tcgplayer?.prices);
    if (!price) return NextResponse.json({ found: false, reason: "no-price", name: card.name });
    return NextResponse.json({
      found: true,
      name: card.name,
      market: price.market,
      variant: price.variant,
      holo: price.holo,
      updatedAt: card.tcgplayer?.updatedAt ?? null,
    });
  } catch {
    return NextResponse.json({ found: false, reason: "unavailable" });
  }
}
