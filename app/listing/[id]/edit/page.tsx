import { notFound, redirect } from "next/navigation";
import SellForm from "@/components/SellForm";
import { getListing } from "@/lib/listings";
import { currentUser } from "@/lib/supabase/server";

export const metadata = { title: "Edit listing — Monster Marketplace" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/listing/${id}/edit`);
  const listing = await getListing(id);
  if (!listing || listing.status === "removed") notFound();
  if (listing.seller_id !== user.id) redirect(`/listing/${id}`);
  return (
    <main className="wrap">
      <SellForm userId={user.id} initial={listing} />
    </main>
  );
}
