import { NextResponse, type NextRequest } from "next/server";
import { cardNumberOnly } from "@/lib/pricing";
import { lookupPrice } from "@/lib/priceTracker";
import { SETS } from "@/lib/sets";
import { hasSupabase } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";

// Current market price (ungraded, Near Mint) for a set + card number, from PokemonPriceTracker.
// Check it in a browser: /api/price?set=Base%20Set&number=4/102&name=Charizard  (add &debug=1 to see the raw answer)
export async function GET(req: NextRequest) {
  // Each lookup spends paid-for credits, so only signed-in members can use it.
  if (hasSupabase && !(await currentUser())) {
    return NextResponse.json({ found: false, reason: "sign-in" }, { status: 401 });
  }
  const setName = req.nextUrl.searchParams.get("set")?.trim() ?? "";
  const number = req.nextUrl.searchParams.get("number") ?? "";
  const name = (req.nextUrl.searchParams.get("name") ?? "").slice(0, 60);
  const debug = req.nextUrl.searchParams.get("debug") === "1";
  if (!SETS.some((s) => s.name === setName) || !/^[A-Za-z0-9-]{1,10}$/.test(cardNumberOnly(number))) {
    return NextResponse.json({ found: false, reason: "need-details" });
  }
  return NextResponse.json(await lookupPrice(setName, number, name, SETS.map((s) => s.name), debug));
}
