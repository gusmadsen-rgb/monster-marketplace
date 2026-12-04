import { redirect } from "next/navigation";
import SellForm from "@/components/SellForm";
import { hasSupabase } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";

export const metadata = { title: "List a card — Monster Marketplace" };

export default async function SellPage() {
  const user = await currentUser();
  if (hasSupabase && !user) redirect("/signin?next=/sell");
  return (
    <main className="wrap">
      <SellForm userId={user?.id ?? null} />
    </main>
  );
}
