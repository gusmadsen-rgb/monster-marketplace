import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL, hasSupabase } from "./env";

/** Supabase client for server pages, acting as the signed-in visitor (if any). */
export async function serverClient() {
  if (!hasSupabase) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server components can't set cookies; middleware refreshes the session instead.
        }
      },
    },
  });
}

export type CurrentUser = { id: string; username: string } | null;

/** The signed-in visitor and their username, or null. */
export async function currentUser(): Promise<CurrentUser> {
  const supabase = await serverClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("username").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, username: profile?.username ?? data.user.email?.split("@")[0] ?? "you" };
}
