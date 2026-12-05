"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { markShipped, releasePayment } from "@/lib/payments";
import { currentUser } from "@/lib/supabase/server";

const reason = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

export async function shipOrder(form: FormData) {
  const user = await currentUser();
  const tracking = String(form.get("tracking") ?? "").trim();
  if (!user || !tracking) return;
  let problem = "";
  try { await markShipped(String(form.get("order")), user.id, tracking); } catch (e) { problem = reason(e); console.error("ship failed:", problem); }
  revalidatePath("/orders");
  if (problem) redirect(`/orders?error=${encodeURIComponent(problem)}`);
}

export async function confirmReceived(form: FormData) {
  const user = await currentUser();
  if (!user) return;
  let problem = "";
  try { await releasePayment(String(form.get("order")), user.id); } catch (e) { problem = reason(e); console.error("release failed:", problem); }
  revalidatePath("/orders");
  redirect(problem ? `/orders?error=${encodeURIComponent(problem)}` : "/orders?released=1");
}
