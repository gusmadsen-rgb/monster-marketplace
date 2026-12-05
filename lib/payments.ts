import "server-only";
import type Stripe from "stripe";
import { SELLER_FEE } from "./sets";
import { adminClient, hasAdmin } from "./supabase/admin";
import { cents, hasStripe, stripe } from "./stripe";

export const paymentsReady = hasStripe && hasAdmin;

export type Order = {
  id: string; listing_id: string | null; buyer_id: string; seller_id: string; title: string; photo: string | null;
  amount: number; fee: number; seller_amount: number; status: "paid" | "shipped" | "completed" | "refunded";
  shipping: { name?: string; address?: Record<string, string | null> } | null; tracking: string | null;
  created_at: string; shipped_at: string | null; completed_at: string | null;
};

const toOrder = (o: Record<string, unknown>) =>
  ({ ...o, amount: Number(o.amount), fee: Number(o.fee), seller_amount: Number(o.seller_amount) }) as Order;

/** A seller's payout account, refreshed from Stripe so "ready" reflects their latest sign-up progress. */
export async function sellerAccount(userId: string, refresh = false) {
  const db = adminClient();
  if (!db) return null;
  const { data, error } = await db.from("seller_accounts").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`Database: ${error.message}`);
  if (!data) return null;
  if (!refresh || data.payouts_ready) return data as { stripe_account_id: string; payouts_ready: boolean };
  const acct = await stripe()!.v2.core.accounts.retrieve(data.stripe_account_id, { include: ["configuration.recipient"] });
  const status = acct.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status;
  const ready = status === "active";
  if (ready !== data.payouts_ready) {
    await db.from("seller_accounts").update({ payouts_ready: ready, updated_at: new Date().toISOString() }).eq("user_id", userId);
  }
  return { stripe_account_id: data.stripe_account_id as string, payouts_ready: ready, needsInfo: status === "restricted" || status === "rejected" };
}

/** Whether buyers can pay this seller right now. */
export async function sellerCanBePaid(userId: string) {
  if (!paymentsReady) return false;
  const db = adminClient()!;
  const { data } = await db.from("seller_accounts").select("payouts_ready").eq("user_id", userId).maybeSingle();
  return Boolean(data?.payouts_ready);
}

/**
 * Records a finished checkout: creates the order and marks the card sold. Safe to call more than once
 * (from the thank-you page and from Stripe's webhook). If someone else bought the card first, refunds.
 */
export async function fulfillCheckout(sessionId: string): Promise<Order | null> {
  const db = adminClient(), s = stripe();
  if (!db || !s) return null;
  const existing = await db.from("orders").select("*").eq("stripe_session_id", sessionId).maybeSingle();
  if (existing.data) return toOrder(existing.data);

  const session = await s.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
  if (session.payment_status !== "paid") return null;
  const meta = session.metadata ?? {};
  const pi = session.payment_intent as Stripe.PaymentIntent | null;
  const amount = (session.amount_total ?? 0) / 100;
  const fee = Math.round(amount * SELLER_FEE * 100) / 100;
  const ship = (session as unknown as { shipping_details?: unknown; collected_information?: { shipping_details?: unknown } });

  const { data: inserted } = await db.from("orders").upsert({
    listing_id: meta.listing_id, buyer_id: meta.buyer_id, seller_id: meta.seller_id,
    title: meta.title ?? "Card", photo: meta.photo || null,
    amount, fee, seller_amount: Math.round((amount - fee) * 100) / 100,
    shipping: ship.collected_information?.shipping_details ?? ship.shipping_details ?? null,
    stripe_session_id: sessionId, payment_intent: pi?.id ?? null,
    charge_id: typeof pi?.latest_charge === "string" ? pi.latest_charge : pi?.latest_charge?.id ?? null,
  }, { onConflict: "stripe_session_id", ignoreDuplicates: true }).select("*");

  if (!inserted?.length) { // the other caller got here first
    const again = await db.from("orders").select("*").eq("stripe_session_id", sessionId).maybeSingle();
    return again.data ? toOrder(again.data) : null;
  }
  const order = toOrder(inserted[0]);

  // Claim the card. If it was no longer available, give the buyer their money back.
  const { data: claimed } = await db.from("listings").update({ status: "sold" }).eq("id", meta.listing_id).eq("status", "active").select("id");
  if (!claimed?.length) {
    if (pi) await s.refunds.create({ payment_intent: pi.id }, { idempotencyKey: `refund-${order.id}` });
    await db.from("orders").update({ status: "refunded" }).eq("id", order.id);
    return { ...order, status: "refunded" };
  }
  return order;
}

export async function ordersFor(userId: string) {
  const db = adminClient();
  if (!db) return { bought: [] as Order[], sold: [] as Order[] };
  const { data } = await db.from("orders").select("*").or(`buyer_id.eq.${userId},seller_id.eq.${userId}`).order("created_at", { ascending: false });
  const all = (data ?? []).map(toOrder);
  return { bought: all.filter((o) => o.buyer_id === userId), sold: all.filter((o) => o.seller_id === userId) };
}

/** Seller adds tracking. */
export async function markShipped(orderId: string, sellerId: string, tracking: string) {
  const db = adminClient()!;
  await db.from("orders").update({ status: "shipped", tracking: tracking.slice(0, 80), shipped_at: new Date().toISOString() })
    .eq("id", orderId).eq("seller_id", sellerId).in("status", ["paid", "shipped"]);
}

/** Buyer confirms the card arrived: send the seller their 85%. */
export async function releasePayment(orderId: string, buyerId: string) {
  const db = adminClient()!, s = stripe()!;
  const { data } = await db.from("orders").select("*").eq("id", orderId).eq("buyer_id", buyerId).maybeSingle();
  if (!data || data.status === "completed" || data.status === "refunded") return;
  const acct = await sellerAccount(data.seller_id);
  if (!acct) throw new Error("The seller has no payout account.");
  // Pay the seller out of this order's own payment (so it works even before that money has settled).
  let charge = data.charge_id as string | null;
  if (!charge && data.payment_intent) {
    const pi = await s.paymentIntents.retrieve(data.payment_intent);
    charge = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id ?? null;
  }
  const transfer = await s.transfers.create({
    amount: cents(Number(data.seller_amount)), currency: "usd", destination: acct.stripe_account_id,
    source_transaction: charge ?? undefined, // the payment already carries its transfer group
    metadata: { order_id: data.id },
  }, { idempotencyKey: `release2-${data.id}` });
  await db.from("orders").update({ status: "completed", transfer_id: transfer.id, completed_at: new Date().toISOString() }).eq("id", data.id);
}
