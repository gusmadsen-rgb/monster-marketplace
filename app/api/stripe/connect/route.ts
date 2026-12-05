import { NextResponse, type NextRequest } from "next/server";
import { paymentsReady, sellerAccount } from "@/lib/payments";
import { stripe } from "@/lib/stripe";
import { adminClient } from "@/lib/supabase/admin";
import { serverClient } from "@/lib/supabase/server";

// "Set up payouts": creates the seller's Stripe Express account (once) and sends them to Stripe's secure sign-up pages.
export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const supabase = await serverClient();
  const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!data.user) return NextResponse.redirect(`${origin}/signin?next=/payouts`, 303);
  if (!paymentsReady) return NextResponse.redirect(`${origin}/payouts?error=setup`, 303);

  const s = stripe()!, db = adminClient()!;
  let acct = await sellerAccount(data.user.id);
  if (!acct) {
    const created = await s.accounts.create({
      type: "express", country: "US", email: data.user.email ?? undefined, business_type: "individual",
      capabilities: { transfers: { requested: true } },
      business_profile: { product_description: "Selling Pokémon cards on Monster Marketplace", mcc: "5945" },
      metadata: { user_id: data.user.id },
    });
    await db.from("seller_accounts").insert({ user_id: data.user.id, stripe_account_id: created.id });
    acct = { stripe_account_id: created.id, payouts_ready: false };
  }
  const link = await s.accountLinks.create({
    account: acct.stripe_account_id, type: "account_onboarding",
    refresh_url: `${origin}/payouts?retry=1`, return_url: `${origin}/payouts?back=1`,
  });
  return NextResponse.redirect(link.url, 303);
}
