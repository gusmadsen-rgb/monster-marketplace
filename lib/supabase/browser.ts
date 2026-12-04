"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL, hasSupabase } from "./env";

/** Supabase client for the browser. Stores the login session in cookies so the server can read it. */
export function browserClient() {
  if (!hasSupabase) throw new Error("The database is not connected yet.");
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}
