import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

// Server-only Supabase client using the secret key. It skips row-level security, so it is only used
// for writes members must not do themselves: recording payments, orders and payout accounts.
const SECRET = process.env.SUPABASE_SECRET_KEY ?? "";
export const hasAdmin = Boolean(SUPABASE_URL && SECRET);

export function adminClient() {
  if (!hasAdmin) return null;
  return createClient(SUPABASE_URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
}
