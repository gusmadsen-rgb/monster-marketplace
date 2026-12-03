import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import ListingTile from "@/components/ListingTile";
import Sidebar from "@/components/Sidebar";
import SortSelect from "@/components/SortSelect";
import { parseFilters, searchListings, setCounts } from "@/lib/listings";
import { POPULAR_SETS, setByName } from "@/lib/sets";

type SP = Record<string, string | string[] | undefined>;

const MODES = [
  ["all", "All listings", "Everything"],
  ["sale", "Buy", "Cash sale only"],
  ["trade", "Trade", "Swap only, no cash"],
  ["both", "Buy or trade", "Seller takes either"],
] as const;

function withParam(sp: SP, key: string, value: string | null) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (k !== key && v !== undefined) (Array.isArray(v) ? v : [v]).forEach((x) => next.append(k, x));
  if (value) next.set(key, value);
  const s = next.toString();
  return s ? `/?${s}` : "/";
}

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const [{ results, counts }, perSet] = await Promise.all([searchListings(f), setCounts()]);

  const heading = f.q ? `Results for “${f.q}”` : f.sets.length === 1 ? f.sets[0] : f.sets.length > 1 ? `${f.sets.length} sets` : "All cards";
  const gradeNote = f.grades.length ? ` · ${f.grades.join(", ")}${f.raw ? ", raw" : ""}` : "";

  return (
    <>
      <nav className="sets" aria-label="Popular sets">
        <div className="wrap">
          <Link className="setchip" href="/" aria-current={f.sets.length === 0}>
            <span className="badge" style={{ "--sc": "#13245c", color: "#ffd60a" } as CSSProperties}>ALL</span>All sets
          </Link>
          {POPULAR_SETS.map((name) => {
            const s = setByName(name)!;
            return (
              <Link key={name} className="setchip" href={`/?set=${encodeURIComponent(name)}`} aria-current={f.sets.length === 1 && f.sets[0] === name}>
                <span className="badge" style={{ "--sc": s.color } as CSSProperties}>{s.abbr}</span>{name}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="wrap layout">
        <div>
          <Suspense><Sidebar setCounts={perSet} /></Suspense>
        </div>
        <section>
          <div className="modes">
            {MODES.map(([key, label, desc]) => (
              <Link key={key} className="mode" href={withParam(sp, "mode", key === "all" ? null : key)} aria-current={f.mode === key}>
                <b>{label} ({counts[key]})</b><span>{desc}</span>
              </Link>
            ))}
          </div>
          <div className="bar">
            <div><h1>{heading}</h1><span className="count">{results.length} listing{results.length === 1 ? "" : "s"}{gradeNote}</span></div>
            <Suspense><SortSelect /></Suspense>
          </div>
          <div className="grid">
            {results.length ? results.map((l) => <ListingTile key={l.id} l={l} />) : (
              <div className="empty">No cards match. Try another search or clear a filter.</div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
