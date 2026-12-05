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
  try {
  let acct = await sellerAccount(data.user.id);
  if (!acct) {
    // Stripe "Accounts v2": a Recipient account receives transfers (we charge the buyer, then pay the seller on delivery).
    const created = await s.v2.core.accounts.create({
      contact_email: data.user.email ?? undefined,
      display_name: (data.user.user_metadata?.username as string | undefined) ?? undefined,
      dashboard: "express",
      identity: { country: "US", entity_type: "individual" },
      configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
      defaults: { currency: "usd", responsibilities: { fees_collector: "application", losses_collector: "application" } },
      metadata: { user_id: data.user.id },
    });
    const saved = await db.from("seller_accounts").insert({ user_id: data.user.id, stripe_account_id: created.id });
    if (saved.error) throw new Error(`Database: ${saved.error.message}`);
    acct = { stripe_account_id: created.id, payouts_ready: false };
  }
  const link = await s.v2.core.accountLinks.create({
    account: acct.stripe_account_id,
    use_case: { type: "account_onboarding", account_onboarding: { refresh_url: `${origin}/payouts?retry=1`, return_url: `${origin}/payouts?back=1` } },
  });
  return NextResponse.redirect(link.url, 303);
  } catch (e) {
    // Show the reason on the Payouts page (only the signed-in member sees it).
    const msg = e instanceof Error ? e.message : String(e);
    console.error("payout setup failed:", msg);
    return NextResponse.redirect(`${origin}/payouts?error=stripe&msg=${encodeURIComponent(msg.slice(0, 300))}`, 303);
  }
}
