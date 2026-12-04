import { createClient } from "@supabase/supabase-js";
import { SEED_LISTINGS } from "./seed";
import { setByName } from "./sets";
import type { Filters, Listing } from "./types";
import { SUPABASE_KEY, SUPABASE_URL, hasSupabase } from "./supabase/env";


/** Real database when keys are configured, otherwise the example listings. Read-only, as a logged-out visitor. */
export const supabase = hasSupabase ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }) : null;
export const usingDemoData = !supabase;

/** "PSA 6" -> "PSA ≤7" so low grades match the "≤7" filter button. */
export const gradeKey = (g: string) => {
  if (g === "Raw") return null;
  const [c, v] = g.split(" ");
  return `${c} ${Number(v) <= 7 ? "≤7" : v}`;
};

export const listingTitle = (l: Listing) =>
  l.sealed ? l.name : `${l.name} ${l.card_number} ${l.set_name}${l.holo ? " Holo" : ""}${l.grade !== "Raw" ? " " + l.grade : ""}`;

async function allListings(): Promise<Listing[]> {
  if (!supabase) return SEED_LISTINGS;
  const { data, error } = await supabase.from("listings_public").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  return (data as Listing[]).map((l) => ({ ...l, price: Number(l.price), seller_rating: Number(l.seller_rating) }));
}

export function matches(l: Listing, f: Filters, ignoreMode = false) {
  const q = f.q.toLowerCase();
  return (
    (!f.sets.length || f.sets.includes(l.set_name)) &&
    (!f.conditions.length || f.conditions.includes(l.condition)) &&
    ((!f.raw && !f.grades.length) || (f.raw && l.grade === "Raw") || f.grades.includes(gradeKey(l.grade) ?? "")) &&
    (f.min === null || l.price >= f.min) &&
    (f.max === null || l.price <= f.max) &&
    (!q || `${listingTitle(l)} ${l.condition}`.toLowerCase().includes(q)) &&
    (ignoreMode || f.mode === "all" || l.mode === f.mode)
  );
}

export async function searchListings(f: Filters) {
  const pool = (await allListings()).filter((l) => matches(l, f, true));
  const counts = {
    all: pool.length,
    sale: pool.filter((l) => l.mode === "sale").length,
    trade: pool.filter((l) => l.mode === "trade").length,
    both: pool.filter((l) => l.mode === "both").length,
  };
  const order = (l: Listing) => setByName(l.set_name)?.order ?? 999;
  const results = pool.filter((l) => f.mode === "all" || l.mode === f.mode);
  const sorters: Record<Filters["sort"], (a: Listing, b: Listing) => number> = {
    best: (a, b) => b.created_at.localeCompare(a.created_at),
    lo: (a, b) => a.price - b.price,
    hi: (a, b) => b.price - a.price,
    new: (a, b) => order(a) - order(b),
    old: (a, b) => order(b) - order(a),
  };
  return { results: results.sort(sorters[f.sort]), counts };
}

export async function setCounts() {
  const counts: Record<string, number> = {};
  for (const l of await allListings()) counts[l.set_name] = (counts[l.set_name] ?? 0) + 1;
  return counts;
}

export async function getListing(id: string): Promise<Listing | null> {
  if (!supabase) return SEED_LISTINGS.find((l) => l.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("listings_public").select("*").eq("id", id).maybeSingle();
  return data ? { ...(data as Listing), price: Number(data.price), seller_rating: Number(data.seller_rating) } : null;
}

type SP = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const one = (v: string | string[] | undefined) => list(v)[0] ?? "";
const num = (v: string) => (v === "" || isNaN(Number(v)) ? null : Number(v));

/** Filters live in the web address, so any search can be bookmarked or shared. */
export function parseFilters(sp: SP): Filters {
  const mode = one(sp.mode);
  const sort = one(sp.sort);
  return {
    q: one(sp.q).trim(),
    sets: list(sp.set),
    conditions: list(sp.cond),
    grades: list(sp.grade),
    raw: one(sp.raw) === "1",
    min: num(one(sp.min)),
    max: num(one(sp.max)),
    mode: (["sale", "trade", "both"].includes(mode) ? mode : "all") as Filters["mode"],
    sort: (["lo", "hi", "new", "old"].includes(sort) ? sort : "best") as Filters["sort"],
  };
}

export const money = (v: number) =>
  "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
