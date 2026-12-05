// Turns a card's market price (ungraded, Near Mint) into a suggested asking price
// for the seller's actual condition and grade.

/** Typical value of each raw condition compared with Near Mint. */
const CONDITION_FACTOR: Record<string, number> = {
  Mint: 1.0,
  "Near Mint": 1.0,
  "Lightly Played": 0.85,
  "Moderately Played": 0.7,
  Damaged: 0.45,
};

/** Rough premium a graded copy sells for compared with a raw Near Mint copy. */
const GRADE_FACTOR: Record<string, number> = { "10": 3.0, "9.5": 2.2, "9": 1.6, "8.5": 1.3, "8": 1.15 };
/** Grading companies' 10s and 9s don't sell for the same amount. */
const GRADER_FACTOR: Record<string, number> = { PSA: 1.0, BGS: 1.0, CGC: 0.85, SGC: 0.85 };

export type PriceSuggestion = { price: number; basis: string; rough: boolean };

const niceRound = (v: number) =>
  v < 20 ? Math.max(0.25, Math.round(v * 4) / 4) : v < 200 ? Math.round(v) : Math.round(v / 5) * 5;

export function suggestPrice(market: number, condition: string, grade: string): PriceSuggestion {
  if (grade === "Raw") {
    const f = CONDITION_FACTOR[condition] ?? 1;
    return { price: niceRound(market * f), basis: f === 1 ? "Near Mint market price" : `${condition} is usually about ${Math.round(f * 100)}% of Near Mint`, rough: false };
  }
  const [grader, value] = grade.split(" ");
  const g = (GRADE_FACTOR[value] ?? 1) * (GRADER_FACTOR[grader] ?? 1);
  return { price: niceRound(market * g), basis: `${grade} copies typically sell for about ${g.toFixed(1)}× a raw Near Mint copy`, rough: true };
}

/** "4/102" -> "4", "SV49/SV94" -> "SV49", "TG01" -> "TG01". */
export const cardNumberOnly = (n: string) => n.trim().split("/")[0].trim().replace(/^0+(?=\d)/, "");
