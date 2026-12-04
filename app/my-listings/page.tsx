import Link from "next/link";
import { redirect } from "next/navigation";
import ListingActions from "@/components/ListingActions";
import { Art } from "@/components/ListingTile";
import { listingTitle, money } from "@/lib/listings";
import { currentUser, serverClient } from "@/lib/supabase/server";
import type { Listing } from "@/lib/types";

export const metadata = { title: "My listings — Monster Marketplace" };

const STATUS_LABEL: Record<string, string> = { active: "Live", sold: "Sold", traded: "Traded", removed: "Removed" };

export default async function MyListings() {
  const user = await currentUser();
  if (!user) redirect("/signin?next=/my-listings");
  const supabase = (await serverClient())!;
  const { data } = await supabase.from("listings_public").select("*").eq("seller_id", user.id).neq("status", "removed").order("created_at", { ascending: false });
  const listings = (data ?? []).map((l) => ({ ...l, price: Number(l.price), seller_rating: Number(l.seller_rating) })) as Listing[];

  return (
    <main className="wrap">
      <div className="bar" style={{ marginTop: 28 }}>
        <div><h1>My listings</h1><span className="count">@{user.username} · {listings.length} listing{listings.length === 1 ? "" : "s"}</span></div>
        <Link className="btn btn-a" href="/sell">+ List a card</Link>
      </div>
      <div className="mine">
        {listings.length === 0 && (
          <div className="empty">You haven&apos;t listed anything yet. <Link href="/sell">List your first card</Link>.</div>
        )}
        {listings.map((l) => (
          <div className="mine-row" key={l.id}>
            <Link href={`/listing/${l.id}`} className="thumb"><Art l={l} /></Link>
            <div>
              <Link href={`/listing/${l.id}`} style={{ fontWeight: 600, textDecoration: "none" }}>{listingTitle(l)}</Link>
              <div className="muted">{l.mode === "trade" ? `Trade · ~${money(l.price)}` : money(l.price)} · <span className={`status ${l.status}`}>{STATUS_LABEL[l.status ?? "active"]}</span></div>
            </div>
            <ListingActions id={l.id} status={l.status ?? "active"} mode={l.mode} photos={l.photos} />
          </div>
        ))}
      </div>
    </main>
  );
}
