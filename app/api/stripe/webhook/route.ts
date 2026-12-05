import { NextResponse, type NextRequest } from "next/server";
import { fulfillCheckout } from "@/lib/payments";
import { stripe } from "@/lib/stripe";

// Stripe calls this after a payment, so the order is recorded even if the buyer closes the tab before the thank-you page.
export async function POST(req: NextRequest) {
  const s = stripe(), secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  let event;
  try {
    event = s.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await fulfillCheckout(event.data.object.id);
  }
  return NextResponse.json({ received: true });
}
