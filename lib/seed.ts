import type { Listing } from "./types";

// Example listings used until the real database is connected. Prices are made up.
type Seed = Omit<Listing, "id" | "created_at" | "sealed" | "hp" | "photos"> & { hp?: number; sealed?: boolean };

const rows: Seed[] = [
  { name: "Chaos Rising booster box (36 packs)", set_name: "Chaos Rising", card_number: "Sealed", energy: "Dark", condition: "Mint", grade: "Raw", price: 189, holo: false, sealed: true, mode: "sale", seller: "packrats", seller_rating: 4.9, location: "Dallas, TX" },
  { name: "Chaos Rising booster pack", set_name: "Chaos Rising", card_number: "Sealed", energy: "Psychic", condition: "Mint", grade: "Raw", price: 6, holo: false, sealed: true, mode: "both", seller: "packrats", seller_rating: 4.9, location: "Dallas, TX" },
  { name: "Umbreon ex", set_name: "Prismatic Evolutions", card_number: "161/131", hp: 280, energy: "Dark", condition: "Mint", grade: "PSA 10", price: 2400, holo: true, mode: "sale", seller: "moonlit_binder", seller_rating: 4.8, location: "Atlanta, GA" },
  { name: "Pikachu ex", set_name: "Surging Sparks", card_number: "238/191", hp: 200, energy: "Electric", condition: "Near Mint", grade: "CGC 10", price: 520, holo: true, mode: "both", seller: "sparkvault", seller_rating: 4.7, location: "Denver, CO" },
  { name: "Charizard ex", set_name: "151", card_number: "199/165", hp: 330, energy: "Fire", condition: "Near Mint", grade: "Raw", price: 115, holo: true, mode: "both", seller: "pokevault22", seller_rating: 4.6, location: "San Diego, CA" },
  { name: "Mew ex", set_name: "151", card_number: "151/165", hp: 180, energy: "Psychic", condition: "Mint", grade: "PSA 10", price: 48, holo: true, mode: "trade", seller: "genelab", seller_rating: 4.6, location: "Chicago, IL" },
  { name: "Rayquaza VMAX", set_name: "Evolving Skies", card_number: "218/203", hp: 320, energy: "Dragon", condition: "Mint", grade: "PSA 10", price: 690, holo: true, mode: "both", seller: "skypillar", seller_rating: 4.9, location: "Miami, FL" },
  { name: "Umbreon VMAX", set_name: "Evolving Skies", card_number: "215/203", hp: 310, energy: "Dark", condition: "Near Mint", grade: "BGS 9.5", price: 610, holo: true, mode: "trade", seller: "moonlit_binder", seller_rating: 4.8, location: "Atlanta, GA" },
  { name: "Charizard GX", set_name: "Hidden Fates", card_number: "SV49/SV94", hp: 250, energy: "Fire", condition: "Near Mint", grade: "PSA 9", price: 160, holo: true, mode: "sale", seller: "shinyhunter", seller_rating: 4.7, location: "Reno, NV" },
  { name: "Charizard", set_name: "Evolutions", card_number: "11/108", hp: 120, energy: "Fire", condition: "Mint", grade: "PSA 10", price: 240, holo: true, mode: "sale", seller: "kantokid", seller_rating: 4.9, location: "Austin, TX" },
  { name: "Blastoise", set_name: "Evolutions", card_number: "21/108", hp: 100, energy: "Water", condition: "Near Mint", grade: "Raw", price: 9, holo: false, mode: "trade", seller: "lakefront", seller_rating: 4.5, location: "Boise, ID" },
  { name: "Lugia", set_name: "Neo Genesis", card_number: "9/111", hp: 90, energy: "Psychic", condition: "Lightly Played", grade: "SGC 8", price: 780, holo: true, mode: "both", seller: "silverwing", seller_rating: 5.0, location: "Raleigh, NC" },
  { name: "Dark Charizard", set_name: "Team Rocket", card_number: "4/82", hp: 80, energy: "Fire", condition: "Lightly Played", grade: "Raw", price: 165, holo: true, mode: "both", seller: "rocketHQ", seller_rating: 4.7, location: "Newark, NJ" },
  { name: "Zapdos", set_name: "Fossil", card_number: "15/62", hp: 80, energy: "Electric", condition: "Near Mint", grade: "BGS 9", price: 260, holo: true, mode: "sale", seller: "stormchaser", seller_rating: 4.9, location: "Phoenix, AZ" },
  { name: "Pikachu", set_name: "Jungle", card_number: "60/64", hp: 50, energy: "Electric", condition: "Lightly Played", grade: "Raw", price: 14, holo: false, mode: "trade", seller: "sparkvault", seller_rating: 4.7, location: "Denver, CO" },
  { name: "Charizard", set_name: "Base Set", card_number: "4/102", hp: 120, energy: "Fire", condition: "Near Mint", grade: "PSA 9", price: 1850, holo: true, mode: "sale", seller: "kantokid", seller_rating: 4.9, location: "Austin, TX" },
  { name: "Blastoise", set_name: "Base Set", card_number: "2/102", hp: 100, energy: "Water", condition: "Near Mint", grade: "CGC 8.5", price: 420, holo: true, mode: "both", seller: "shellshock", seller_rating: 5.0, location: "Seattle, WA" },
  { name: "Venusaur", set_name: "Base Set", card_number: "15/102", hp: 100, energy: "Grass", condition: "Moderately Played", grade: "PSA 6", price: 120, holo: true, mode: "sale", seller: "bloomcards", seller_rating: 4.8, location: "Portland, OR" },
];

export const SEED_LISTINGS: Listing[] = rows.map((r, i) => ({
  ...r,
  id: String(i + 1),
  hp: r.hp ?? null,
  sealed: r.sealed ?? false,
  photos: [],
  created_at: new Date(Date.UTC(2026, 11, 1) - i * 3600_000).toISOString(),
}));
