import { NextResponse, type NextRequest } from "next/server";
import { sellerAccount } from "@/lib/payments";
import { stripe } from "@/lib/stripe";
import { currentUser } from "@/lib/supabase/server";

// Opens the seller's own Stripe Express dashboard (payouts, bank details).
export async function POST(req: NextRequest) {
  const user = await currentUser();
  const acct = user && (await sellerAccount(user.id));
  if (!acct) return NextResponse.redirect(`${req.nextUrl.origin}/payouts`, 303);
  const link = await stripe()!.accounts.createLoginLink(acct.stripe_account_id);
  return NextResponse.redirect(link.url, 303);
}
