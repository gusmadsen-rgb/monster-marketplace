import { NextResponse, type NextRequest } from "next/server";
import { cardNumberOnly } from "@/lib/pricing";
import { SETS } from "@/lib/sets";
import { lookupMarketPrice } from "@/lib/tcgplayer";

// Current TCGplayer market price (ungraded, Near Mint) for a set + card number.
// Open /api/price?set=Base%20Set&number=4/102 in a browser to check the lookup directly.
export async function GET(req: NextRequest) {
  const setName = req.nextUrl.searchParams.get("set")?.trim() ?? "";
  const number = req.nextUrl.searchParams.get("number") ?? "";
  if (!SETS.some((s) => s.name === setName) || !/^[A-Za-z0-9-]{1,10}$/.test(cardNumberOnly(number))) {
    return NextResponse.json({ found: false, reason: "need-details" });
  }
  const result = await lookupMarketPrice(setName, number, SETS.map((s) => s.name));
  return NextResponse.json(result);
}
