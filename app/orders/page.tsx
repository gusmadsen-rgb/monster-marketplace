import Link from "next/link";
import { redirect } from "next/navigation";
import { fulfillCheckout, ordersFor, type Order } from "@/lib/payments";
import { money } from "@/lib/listings";
import { currentUser } from "@/lib/supabase/server";
import { confirmReceived, shipOrder } from "./actions";

export const metadata = { title: "Orders — Monster Marketplace" };

const LABEL: Record<Order["status"], string> = { paid: "Paid · waiting to ship", shipped: "Shipped", completed: "Complete", refunded: "Refunded" };

function Address({ o }: { o: Order }) {
  const a = o.shipping?.address;
  if (!a) return null;
  return (
    <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
      Ship to: {o.shipping?.name}, {[a.line1, a.line2, a.city, a.state, a.postal_code].filter(Boolean).join(", ")}
    </div>
  );
}

function Row({ o, side }: { o: Order; side: "bought" | "sold" }) {
  return (
    <div className="mine-row">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="thumb">{o.photo ? <img src={o.photo} alt="" /> : null}</div>
      <div>
        {o.listing_id ? <Link href={`/listing/${o.listing_id}`} style={{ fontWeight: 600, textDecoration: "none" }}>{o.title}</Link> : <b>{o.title}</b>}
        <div className="muted">
          {side === "bought" ? `Paid ${money(o.amount)}` : `Sold for ${money(o.amount)} · you get ${money(o.seller_amount)}`} · <span className={`status ${o.status}`}>{LABEL[o.status]}</span>
          {o.tracking && <> · Tracking: {o.tracking}</>}
        </div>
        {side === "sold" && o.status === "paid" && <Address o={o} />}
        {side === "bought" && o.status === "refunded" && <div className="muted" style={{ fontSize: 13 }}>Someone bought this card just before you. Your money has been refunded.</div>}
      </div>
      <div>
        {side === "sold" && (o.status === "paid" || o.status === "shipped") && (
          <form action={shipOrder} className="ship-form">
            <input type="hidden" name="order" value={o.id} />
            <input name="tracking" placeholder="Tracking number" defaultValue={o.tracking ?? ""} required maxLength={80} />
            <button className="btn btn-o">{o.status === "shipped" ? "Update" : "Mark shipped"}</button>
          </form>
        )}
        {side === "sold" && o.status === "shipped" && <div className="muted" style={{ fontSize: 13 }}>You&apos;ll be paid when the buyer confirms it arrived.</div>}
        {side === "bought" && (o.status === "paid" || o.status === "shipped") && (
          <form action={confirmReceived}>
            <input type="hidden" name="order" value={o.id} />
            <button className="btn btn-a" disabled={o.status !== "shipped"} title={o.status !== "shipped" ? "Available once the seller ships" : undefined}>I got it, release payment</button>
          </form>
        )}
      </div>
    </div>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await currentUser();
  const sp = await searchParams;
  if (!user) redirect(`/signin?next=/orders${sp.paid ? `?paid=${encodeURIComponent(sp.paid)}` : ""}`);
  const justPaid = sp.paid && /^cs_[A-Za-z0-9_]+$/.test(sp.paid) ? await fulfillCheckout(sp.paid).catch(() => null) : null;
  const { bought, sold } = await ordersFor(user.id);

  return (
    <main className="wrap">
      <h1 style={{ marginTop: 28 }}>Orders</h1>
      {sp.error && <div className="note error" role="alert">Something went wrong: {sp.error}</div>}
      {sp.released && <div className="note" role="status">✓ Thanks! The seller has been paid.</div>}
      {justPaid && justPaid.status !== "refunded" && (
        <div className="note" role="status">🎉 Payment received for <b>{justPaid.title}</b>. The seller has been told to ship it. Your money is held safely until you confirm it arrived.</div>
      )}
      <h2>Purchases</h2>
      <div className="mine">
        {bought.length ? bought.map((o) => <Row key={o.id} o={o} side="bought" />) : <div className="empty">No purchases yet. <Link href="/">Browse cards</Link>.</div>}
      </div>
      <h2>Sales</h2>
      <div className="mine">
        {sold.length ? sold.map((o) => <Row key={o.id} o={o} side="sold" />) : <div className="empty">No sales yet.</div>}
      </div>
    </main>
  );
}
