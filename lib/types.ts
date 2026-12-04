export type ListingMode = "sale" | "trade" | "both";
export type Energy = "Fire" | "Water" | "Grass" | "Electric" | "Psychic" | "Dragon" | "Dark";

export type Listing = {
  id: string;
  name: string;
  set_name: string;
  card_number: string;
  hp: number | null;
  energy: Energy;
  condition: string;
  /** "Raw" or "<grader> <grade>", e.g. "PSA 9" */
  grade: string;
  /** Asking price, or estimated value for trade-only listings (USD) */
  price: number;
  holo: boolean;
  sealed: boolean;
  /** Public photo URLs, first one is the cover */
  photos: string[];
  seller_id?: string;
  status?: string;
  mode: ListingMode;
  seller: string;
  seller_rating: number;
  location: string;
  created_at: string;
};

export type Filters = {
  q: string;
  sets: string[];
  conditions: string[];
  grades: string[];
  raw: boolean;
  min: number | null;
  max: number | null;
  mode: "all" | ListingMode;
  sort: "best" | "lo" | "hi" | "new" | "old";
};
