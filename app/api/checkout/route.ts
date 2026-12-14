import { NextResponse, type NextRequest } from "next/server";
import { getListing, listingTitle } from "@/lib/listings";
import { paymentsReady, sellerCanBePaid } from "@/lib/payments";
import { cents, stripe } from "@/lib/stripe";
import { currentUser } from "@/lib/supabase/server";

// "Buy now": sends the buyer to Stripe's secure payment page. The money is held until they confirm the card arrived.
export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const id = String((await req.formData()).get("listing") ?? "");
  const back = (msg: string) => NextResponse.redirect(`${origin}/listing/${id}?error=${msg}`, 303);
  const user = await currentUser();
  if (!user) return NextResponse.redirect(`${origin}/signin?next=/listing/${id}`, 303);
  const l = await getListing(id);
  if (!l || !l.seller_id) return NextResponse.redirect(`${origin}/`, 303);
  if (!paymentsReady) return back("unavailable");
  if (l.status !== "active" || l.mode === "trade") return back("gone");
  if (l.seller_id === user.id) return back("own");
  if (!(await sellerCanBePaid(l.seller_id))) return back("seller");

  try {
  const title = listingTitle(l);
  const photo = l.photos[0] ?? "";
  const session = await stripe()!.checkout.sessions.create({
    mode: "payment",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: cents(l.price), product_data: { name: title, images: photo ? [photo] : undefined } } }],
    shipping_address_collection: { allowed_countries: ["US"] },
    metadata: { listing_id: l.id, buyer_id: user.id, seller_id: l.seller_id, title: title.slice(0, 200), photo: photo.slice(0, 450) },
    payment_intent_data: { transfer_group: `listing_${l.id}`, description: `Monster Marketplace: ${title}`.slice(0, 200) },
    success_url: `${origin}/orders?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/listing/${l.id}`,
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  });
  return NextResponse.redirect(session.url!, 303);
  } catch (e) {
    const msg = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    console.error("checkout failed:", msg);
    return NextResponse.redirect(`${origin}/listing/${id}?error=checkout&msg=${encodeURIComponent(msg)}`, 303);
  }
}
