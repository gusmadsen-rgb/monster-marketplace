import Link from "next/link";
import CardArt from "./CardArt";
import { listingTitle, money } from "@/lib/listings";
import type { Listing } from "@/lib/types";

export const MODE_LABEL = { sale: "Buy", trade: "Trade", both: "Buy or trade" } as const;

export function shippingText(l: Listing) {
  if (l.mode === "trade") return "Ships after both sides confirm";
  return l.price >= 100 ? "Free tracked shipping" : "+$1.50 shipping";
}

export function Price({ l, big }: { l: Listing; big?: boolean }) {
  const style = big ? { fontSize: 32 } : undefined;
  if (l.mode === "trade") return <div className="price trade" style={style}>Trade · ~{money(l.price)} value</div>;
  return <div className="price" style={style}>{money(l.price)}</div>;
}

export function Art({ l }: { l: Listing }) {
  if (l.photos?.length) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="photo" src={l.photos[0]} alt={listingTitle(l)} loading="lazy" />;
  }
  return <CardArt name={l.name} setName={l.set_name} number={l.card_number} hp={l.hp} energy={l.energy} holo={l.holo} sealed={l.sealed} />;
}

export default function ListingTile({ l }: { l: Listing }) {
  return (
    <Link className="item" href={`/listing/${l.id}`}>
      <span className={`ribbon r-${l.mode}`}>{MODE_LABEL[l.mode]}</span>
      <div className="thumb"><Art l={l} /></div>
      <div className="title">{listingTitle(l)}</div>
      <Price l={l} />
      <div className="muted">{shippingText(l)}</div>
      <div className="tags">
        <span className="tag">{l.sealed ? "Sealed" : l.condition}</span>
        {l.grade !== "Raw" && <span className="tag">{l.grade}</span>}
      </div>
      <div className="muted">@{l.seller} · ★ {l.seller_rating.toFixed(1)}</div>
    </Link>
  );
}
