// Matches our set names to TCGplayer-style set names ("SWSH07: Evolving Skies", "SM Base Set", "Hidden Fates: Shiny Vault").

type Group = { groupId: number; name: string };

/** Lowercase, "&" -> "and", drop TCGplayer's code prefixes ("SWSH07:", "SM -", "SV:") and a trailing "Base Set". */
export function setKey(name: string) {
  return name
    .toLowerCase()
    .replace(/é/g, "e")
    .replace(/^(swsh\d*|sv\d*|sm\d*|xy\d*|me\d*|bw\d*|dp\d*|hgss\d*)\s*[:\-–]\s*/, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const loose = (k: string) => k.replace(/\band\b/g, "").replace(/\bbase set\b/g, "").replace(/\s+/g, " ").trim();

/** Our set names that TCGplayer spells very differently. */
const ALIASES: Record<string, string[]> = {
  "Sun & Moon": ["SM Base Set"],
  XY: ["XY Base Set"],
  "151": ["SV: Scarlet & Violet 151"],
  "Black Bolt & White Flare": ["SV: Black Bolt", "SV: White Flare"],
};
/** Extra TCGplayer groups that hold part of a set's cards (e.g. Hidden Fates SV49 lives in "Shiny Vault"). */
const SUBSETS = ["shiny vault", "trainer gallery", "galarian gallery", "classic collection"];

/** The TCGplayer groups that hold a set's cards, best match first. `otherSets` stops "Base Set" matching "Base Set 2". */
export function matchGroups(setName: string, groups: Group[], otherSets: string[]) {
  const wanted = (ALIASES[setName] ?? [setName]).map(setKey);
  const others = new Set(otherSets.filter((s) => s !== setName).map((s) => loose(setKey(s))));
  const exact = groups.filter((g) => wanted.some((w) => setKey(g.name) === w || loose(setKey(g.name)) === loose(w)));
  const sub = groups.filter((g) => wanted.some((w) => SUBSETS.some((s) => setKey(g.name) === `${w} ${s}`)));
  const ends = exact.length ? [] : groups
    .filter((g) => wanted.some((w) => setKey(g.name).endsWith(` ${w}`)) && !others.has(loose(setKey(g.name))))
    .sort((a, b) => a.name.length - b.name.length);
  return [...exact, ...sub, ...ends].filter((g, i, all) => all.findIndex((x) => x.groupId === g.groupId) === i);
}
