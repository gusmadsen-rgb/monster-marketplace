// English Pokémon TCG expansions, newest first, grouped by era.
// Checked December 2026 against published release schedules. Add new sets at the top.
// Later this list should come from a card database so new sets appear automatically.
type Era = { era: string; color: string; sets: [string, number][] };

const ERAS: Era[] = [
  { era: "Mega Evolution", color: "#6a3cc9", sets: [["Delta Reign", 2026], ["30th Celebration", 2026], ["Pitch Black", 2026], ["Chaos Rising", 2026], ["Perfect Order", 2026], ["Ascended Heroes", 2026], ["Phantasmal Flames", 2025], ["Mega Evolution", 2025]] },
  { era: "Scarlet & Violet", color: "#c62f6b", sets: [["Black Bolt & White Flare", 2025], ["Destined Rivals", 2025], ["Journey Together", 2025], ["Prismatic Evolutions", 2025], ["Surging Sparks", 2024], ["Stellar Crown", 2024], ["Shrouded Fable", 2024], ["Twilight Masquerade", 2024], ["Temporal Forces", 2024], ["Paldean Fates", 2024], ["Paradox Rift", 2023], ["151", 2023], ["Obsidian Flames", 2023], ["Paldea Evolved", 2023], ["Scarlet & Violet", 2023]] },
  { era: "Sword & Shield", color: "#2a8fb5", sets: [["Crown Zenith", 2023], ["Silver Tempest", 2022], ["Lost Origin", 2022], ["Pokémon GO", 2022], ["Astral Radiance", 2022], ["Brilliant Stars", 2022], ["Fusion Strike", 2021], ["Celebrations", 2021], ["Evolving Skies", 2021], ["Chilling Reign", 2021], ["Battle Styles", 2021], ["Shining Fates", 2021], ["Vivid Voltage", 2020], ["Champion's Path", 2020], ["Darkness Ablaze", 2020], ["Rebel Clash", 2020], ["Sword & Shield", 2020]] },
  { era: "Sun & Moon", color: "#e07a1f", sets: [["Cosmic Eclipse", 2019], ["Hidden Fates", 2019], ["Unified Minds", 2019], ["Unbroken Bonds", 2019], ["Detective Pikachu", 2019], ["Team Up", 2019], ["Lost Thunder", 2018], ["Dragon Majesty", 2018], ["Celestial Storm", 2018], ["Forbidden Light", 2018], ["Ultra Prism", 2018], ["Crimson Invasion", 2017], ["Shining Legends", 2017], ["Burning Shadows", 2017], ["Guardians Rising", 2017], ["Sun & Moon", 2017]] },
  { era: "XY", color: "#d6492b", sets: [["Evolutions", 2016], ["Steam Siege", 2016], ["Fates Collide", 2016], ["Generations", 2016], ["BREAKpoint", 2016], ["BREAKthrough", 2015], ["Ancient Origins", 2015], ["Roaring Skies", 2015], ["Double Crisis", 2015], ["Primal Clash", 2015], ["Phantom Forces", 2014], ["Furious Fists", 2014], ["Flashfire", 2014], ["XY", 2014]] },
  { era: "Black & White", color: "#3a3a48", sets: [["Legendary Treasures", 2013], ["Plasma Blast", 2013], ["Plasma Freeze", 2013], ["Plasma Storm", 2013], ["Boundaries Crossed", 2012], ["Dragon Vault", 2012], ["Dragons Exalted", 2012], ["Dark Explorers", 2012], ["Next Destinies", 2012], ["Noble Victories", 2011], ["Emerging Powers", 2011], ["Black & White", 2011]] },
  { era: "HeartGold & SoulSilver", color: "#b8902a", sets: [["Call of Legends", 2011], ["Triumphant", 2010], ["Undaunted", 2010], ["Unleashed", 2010], ["HeartGold & SoulSilver", 2010]] },
  { era: "Diamond & Pearl / Platinum", color: "#4a6fd0", sets: [["Arceus", 2009], ["Supreme Victors", 2009], ["Rising Rivals", 2009], ["Platinum", 2009], ["Stormfront", 2008], ["Legends Awakened", 2008], ["Majestic Dawn", 2008], ["Great Encounters", 2008], ["Secret Wonders", 2007], ["Mysterious Treasures", 2007], ["Diamond & Pearl", 2007]] },
  { era: "EX", color: "#c23a3a", sets: [["Power Keepers", 2007], ["Dragon Frontiers", 2006], ["Crystal Guardians", 2006], ["Holon Phantoms", 2006], ["Legend Maker", 2006], ["Delta Species", 2005], ["Unseen Forces", 2005], ["Emerald", 2005], ["Deoxys", 2005], ["Team Rocket Returns", 2004], ["FireRed & LeafGreen", 2004], ["Hidden Legends", 2004], ["Team Magma vs Team Aqua", 2004], ["Dragon", 2003], ["Sandstorm", 2003], ["Ruby & Sapphire", 2003]] },
  { era: "e-Card", color: "#3d8f7a", sets: [["Skyridge", 2003], ["Aquapolis", 2003], ["Expedition", 2002]] },
  { era: "Original (WOTC)", color: "#2b6cd6", sets: [["Legendary Collection", 2002], ["Neo Destiny", 2002], ["Neo Revelation", 2001], ["Neo Discovery", 2001], ["Neo Genesis", 2000], ["Gym Challenge", 2000], ["Gym Heroes", 2000], ["Team Rocket", 2000], ["Base Set 2", 2000], ["Fossil", 1999], ["Jungle", 1999], ["Base Set", 1999]] },
];

export type CardSet = { name: string; year: number; era: string; color: string; order: number; abbr: string };

const abbr = (n: string) =>
  n.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean)
    .map((w) => (/^\d+$/.test(w) ? w : w[0])).join("").slice(0, 3).toUpperCase();

export const SETS: CardSet[] = ERAS.flatMap((e) => e.sets.map(([name, year]) => ({ name, year, era: e.era, color: e.color, order: 0, abbr: abbr(name) })))
  .map((s, i) => ({ ...s, order: i }));

export const setByName = (name: string) => SETS.find((s) => s.name === name);

export const POPULAR_SETS = ["Delta Reign", "30th Celebration", "Chaos Rising", "Prismatic Evolutions", "Surging Sparks", "151", "Evolving Skies", "Hidden Fates", "Evolutions", "Team Rocket", "Base Set"];

export const CONDITIONS = ["Mint", "Near Mint", "Lightly Played", "Moderately Played", "Damaged"] as const;
export const GRADERS = ["PSA", "BGS", "CGC", "SGC"] as const;
export const GRADES = ["10", "9.5", "9", "8.5", "8", "≤7"] as const;
/** PSA does not issue 9.5 grades. */
export const gradeExists = (grader: string, grade: string) => !(grader === "PSA" && grade === "9.5");

/** Platform fee on every sale. Sellers keep the rest: "You keep 85%, every card, every time." */
export const SELLER_FEE = 0.15;
export const SELLER_KEEPS = "85%";
export const FEE_PERCENT = "15%";
export const KEEP_PROMISE = "You keep 85%, every card, every time.";
/** Flat fee each trader pays per completed trade. */
export const TRADE_FEE = 4;
export const TRADE_PROMISE = "Trades are a flat $4, every trade, every card, every time.";
