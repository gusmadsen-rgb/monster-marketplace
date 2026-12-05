import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import Gallery from "@/components/Gallery";
import { Art, Price, shippingText } from "@/components/ListingTile";
import { getListing, listingTitle, money } from "@/lib/listings";
import { FEE_PERCENT, KEEP_PROMISE, SELLER_FEE, TRADE_FEE, setByName } from "@/lib/sets";
import { currentUser } from "@/lib/supabase/server";

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [l, user] = await Promise.all([getListing(id), currentUser()]);
  if (!l || l.status === "removed") notFound();
  const mine = Boolean(user && l.seller_id === user.id);
  const closed = l.status === "sold" || l.status === "traded";
  const s = setByName(l.set_name);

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
          {/* Buying and trading get wired up once payments are connected. */}
          {!closed && !mine && <div className="btns">
            {l.mode !== "trade" && <><button className="btn btn-a" disabled title="Coming soon">Buy now</button><button className="btn btn-o" disabled title="Coming soon">Make an offer</button></>}
            {l.mode !== "sale" && <button className="btn btn-gr" disabled title="Coming soon">Offer a trade</button>}
          </div>}
          <div className="note">
            {l.mode === "trade"
              ? `Trades are protected: both cards ship with tracking, and each trader pays a flat $${TRADE_FEE} fee.`
              : `Your payment is held until the card arrives as described. The seller receives ${money(+(l.price * (1 - SELLER_FEE)).toFixed(2))} after the ${FEE_PERCENT} fee. ${KEEP_PROMISE}`}
          </div>
          <p className="muted">Buying and trading open once checkout is connected.</p>
        </div>
      </div>
    </main>
  );
}
