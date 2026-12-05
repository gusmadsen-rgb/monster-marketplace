"use server";
import { revalidatePath } from "next/cache";
import { markShipped, releasePayment } from "@/lib/payments";
import { currentUser } from "@/lib/supabase/server";

export async function shipOrder(form: FormData) {
  const user = await currentUser();
  const tracking = String(form.get("tracking") ?? "").trim();
  if (!user || !tracking) return;
  await markShipped(String(form.get("order")), user.id, tracking);
  revalidatePath("/orders");
}

export async function confirmReceived(form: FormData) {
  const user = await currentUser();
  if (!user) return;
  await releasePayment(String(form.get("order")), user.id);
  revalidatePath("/orders");
}
