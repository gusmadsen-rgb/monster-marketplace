import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import Gallery from "@/components/Gallery";
import { Art, Price, shippingText } from "@/components/ListingTile";
import { getListing, listingTitle, money } from "@/lib/listings";
import { FEE_PERCENT, KEEP_PROMISE, SELLER_FEE, TRADE_PROMISE, setByName } from "@/lib/sets";
import { paymentsReady, sellerCanBePaid } from "@/lib/payments";
import { currentUser } from "@/lib/supabase/server";

const ERRORS: Record<string, string> = {
  gone: "Sorry, this card is no longer available.",
  own: "This is your own listing.",
  seller: "This seller hasn't finished setting up payouts yet, so the card can't be bought right now.",
  unavailable: "Checkout isn't available right now. Please try again soon.",
};

export default async function ListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const error = sp.error === "checkout" ? `Checkout couldn't start: ${sp.msg ?? "unknown problem"}` : ERRORS[sp.error ?? ""];
  const [l, user] = await Promise.all([getListing(id), currentUser()]);
  if (!l || l.status === "removed") notFound();
  const mine = Boolean(user && l.seller_id === user.id);
  const closed = l.status === "sold" || l.status === "traded";
  const s = setByName(l.set_name);
  const canBuy = !closed && !mine && l.mode !== "trade" && Boolean(l.seller_id) && (await sellerCanBePaid(l.seller_id!));

  return (
    <main className="wrap">
      <Link className="back" href="/">← Back to all cards</Link>
      <div className="detail">
        <div>{l.photos.length ? <Gallery photos={l.photos} alt={listingTitle(l)} /> : <div className="thumb"><Art l={l} /></div>}</div>
        <div>
          <h1>{l.name}</h1>
          <p className="muted" style={{ fontSize: 15, margin: "0 0 14px" }}>
            {s && <span className="badge" style={{ "--sc": s.color, width: 24, height: 24, fontSize: 8, verticalAlign: -7, marginRight: 6 } as CSSProperties}>{s.abbr}</span>}
            <Link href={`/?set=${encodeURIComponent(l.set_name)}`}>{l.set_name}</Link>{s ? ` (${s.year})` : ""} · {l.card_number}{l.holo ? " · Holo" : ""}
          </p>
          <Price l={l} big />
          <p className="muted" style={{ margin: "2px 0 12px" }}>{shippingText(l)}</p>

          <div className="row"><span>Listing type</span><span>{l.mode === "sale" ? "For sale" : l.mode === "trade" ? "Trade only" : "For sale or trade"}</span></div>
          <div className="row"><span>Condition</span><span>{l.condition}</span></div>
          <div className="row"><span>Grading</span><span>{l.sealed ? "Factory sealed" : l.grade === "Raw" ? "Ungraded (raw)" : l.grade}</span></div>
          <div className="row"><span>Seller</span><span>@{l.seller} · ★ {l.seller_rating.toFixed(1)}</span></div>
          <div className="row"><span>Ships from</span><span>{l.location}</span></div>

          {closed && <div className="note" role="status">This card has been {l.status}. It&apos;s no longer available.</div>}
          {mine && (
            <div className="btns">
              <Link className="btn btn-a" href={`/listing/${l.id}/edit`}>Edit listing</Link>
              <Link className="btn btn-o" href="/my-listings">My listings</Link>
            </div>
          )}
          {error && <div className="note error" role="alert">{error}</div>}
          {!closed && !mine && <div className="btns">
            {l.mode !== "trade" && (canBuy
              ? <form action="/api/checkout" method="post"><input type="hidden" name="listing" value={l.id} /><button className="btn btn-a">{user ? "Buy now" : "Sign in to buy"}</button></form>
              : <button className="btn btn-a" disabled title="Not available yet">Buy now</button>)}
            {l.mode !== "sale" && <button className="btn btn-gr" disabled title="Coming soon">Offer a trade</button>}
          </div>}
          {mine && l.mode !== "trade" && !closed && paymentsReady && !(await sellerCanBePaid(user!.id)) && (
            <div className="note">Buyers can&apos;t pay you yet. <Link href="/payouts">Set up payouts</Link> to start selling.</div>
          )}
          <div className="note">
            {l.mode === "trade"
              ? `Trades are protected: both cards ship with tracking. ${TRADE_PROMISE}`
              : `Your payment is held until the card arrives as described. The seller receives ${money(+(l.price * (1 - SELLER_FEE)).toFixed(2))} after the ${FEE_PERCENT} fee. ${KEEP_PROMISE}`}
          </div>
          {!canBuy && !closed && !mine && l.mode !== "trade" && <p className="muted">{paymentsReady ? "This seller is still setting up payouts." : "Checkout opens soon."}</p>}
          {l.mode !== "sale" && <p className="muted">Trade offers are coming soon.</p>}
        </div>
      </div>
    </main>
  );
}
