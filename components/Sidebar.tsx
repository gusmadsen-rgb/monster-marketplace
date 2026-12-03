"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CONDITIONS, GRADERS, GRADES, SETS, gradeExists } from "@/lib/sets";

const COLLAPSED = 8;

export default function Sidebar({ setCounts }: { setCounts: Record<string, number> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const [find, setFind] = useState("");
  const [open, setOpen] = useState(false);

  const selected = (key: string) => params.getAll(key);
  const go = (next: URLSearchParams) => router.push(`${pathname}?${next.toString()}`, { scroll: false });

  const toggle = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    const cur = next.getAll(key);
    next.delete(key);
    (cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]).forEach((v) => next.append(key, v));
    go(next);
  };
  const setOne = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    go(next);
  };

  const sets = selected("set");
  const visibleSets = showAll
    ? SETS.filter((s) => s.name.toLowerCase().includes(find.toLowerCase()))
    : SETS.filter((s, i) => i < COLLAPSED || sets.includes(s.name));

  let lastEra = "";
  return (
    <>
      <button className="btn btn-o ftog" onClick={() => setOpen(!open)} aria-expanded={open} style={{ marginBottom: 12 }}>
        {open ? "Hide filters" : "Filters"}
      </button>
      <aside className={`side${open ? " open" : ""}`}>
        <h3>Set <small>newest first</small></h3>
        {showAll && <input className="field" placeholder="Find a set…" aria-label="Find a set" value={find} onChange={(e) => setFind(e.target.value)} />}
        <div className={`setlist${showAll ? " long" : ""}`}>
          {visibleSets.map((s) => {
            const header = showAll && s.era !== lastEra ? <div className="era-hd">{s.era}</div> : null;
            lastEra = s.era;
            return (
              <div key={s.name}>
                {header}
                <label className="opt">
                  <input type="checkbox" checked={sets.includes(s.name)} onChange={() => toggle("set", s.name)} />
                  {s.name} <span className="era">{s.year}</span>
                  <span className="n">{setCounts[s.name] ?? ""}</span>
                </label>
              </div>
            );
          })}
          {showAll && visibleSets.length === 0 && <p className="muted">No set with that name.</p>}
        </div>
        <button className="linkbtn" onClick={() => { setShowAll(!showAll); setFind(""); }}>
          {showAll ? "▴ Show fewer sets" : `▾ More sets (${SETS.length - COLLAPSED} more, back to Base Set)`}
        </button>

        <h3>Condition</h3>
        {CONDITIONS.map((c) => (
          <label className="opt" key={c}>
            <input type="checkbox" checked={selected("cond").includes(c)} onChange={() => toggle("cond", c)} /> {c}
          </label>
        ))}

        <h3>Grading <small>pick company + grade</small></h3>
        <label className="opt">
          <input type="checkbox" checked={params.get("raw") === "1"} onChange={(e) => setOne("raw", e.target.checked ? "1" : "")} /> Ungraded (raw) cards
        </label>
        <div className="grades">
          <span />
          {GRADES.map((g) => <span className="gh" key={g}>{g}</span>)}
          {GRADERS.map((c) => (
            <div key={c} style={{ display: "contents" }}>
              <b>{c}</b>
              {GRADES.map((g) => gradeExists(c, g) ? (
                <button key={g} className="gch" aria-pressed={selected("grade").includes(`${c} ${g}`)} aria-label={`${c} ${g}`} onClick={() => toggle("grade", `${c} ${g}`)}>{g}</button>
              ) : <span key={g} />)}
            </div>
          ))}
        </div>

        <h3>Price</h3>
        <form className="pr" onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const next = new URLSearchParams(params);
          for (const k of ["min", "max"]) { const v = String(fd.get(k) ?? ""); if (v) next.set(k, v); else next.delete(k); }
          go(next);
        }}>
          <input className="field" name="min" type="number" min="0" placeholder="$ Min" aria-label="Minimum price" defaultValue={params.get("min") ?? ""} />
          <span>to</span>
          <input className="field" name="max" type="number" min="0" placeholder="$ Max" aria-label="Maximum price" defaultValue={params.get("max") ?? ""} />
          <button className="btn btn-o" style={{ minHeight: 38, padding: "6px 10px" }}>Go</button>
        </form>

        <button className="linkbtn" style={{ marginTop: 14 }} onClick={() => router.push(pathname)}>Clear all filters</button>
      </aside>
    </>
  );
}
