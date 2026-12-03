"use client";

import { useState } from "react";
import CardArt from "@/components/CardArt";
import { money } from "@/lib/listings";
import { CONDITIONS, GRADERS, GRADES, SELLER_FEE, SETS, TRADE_FEE, gradeExists } from "@/lib/sets";
import type { ListingMode } from "@/lib/types";

const GRADE_OPTIONS = ["Raw", ...GRADERS.flatMap((c) => GRADES.filter((g) => g !== "≤7" && gradeExists(c, g)).map((g) => `${c} ${g}`))];

export default function SellPage() {
  const [mode, setMode] = useState<ListingMode>("sale");
  const [name, setName] = useState("");
  const [setName_, setSetName] = useState(SETS[0].name);
  const [number, setNumber] = useState("");
  const [holo, setHolo] = useState(false);
  const [price, setPrice] = useState("");
  const [done, setDone] = useState(false);
  const p = Math.max(0, Number(price) || 0);

  return (
    <main className="wrap">
      <div className="detail form">
        <div>
          <div className="thumb"><CardArt name={name || "Your card"} setName={setName_} number={number} hp={null} energy="Electric" holo={holo} sealed={false} /></div>
          <p className="muted">Photo uploads come next. For now this shows a placeholder drawing.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
          <h1>List a card</h1>
          <label className="lbl">I want to</label>
          <div className="seg">
            {(["sale", "trade", "both"] as const).map((m) => (
              <label key={m}><input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />{m === "sale" ? "Sell" : m === "trade" ? "Trade" : "Either"}</label>
            ))}
          </div>
          <label className="lbl" htmlFor="name">Card name</label>
          <input id="name" required placeholder="e.g. Charizard" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="two">
            <div><label className="lbl" htmlFor="set">Set</label>
              <select id="set" value={setName_} onChange={(e) => setSetName(e.target.value)}>{SETS.map((s) => <option key={s.name}>{s.name}</option>)}</select></div>
            <div><label className="lbl" htmlFor="num">Card number</label>
              <input id="num" placeholder="e.g. 4/102" value={number} onChange={(e) => setNumber(e.target.value)} /></div>
          </div>
          <div className="two">
            <div><label className="lbl" htmlFor="cond">Condition</label>
              <select id="cond" defaultValue="Near Mint">{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="lbl" htmlFor="grade">Grading</label>
              <select id="grade">{GRADE_OPTIONS.map((g) => <option key={g}>{g}</option>)}</select></div>
          </div>
          <label className="lbl" htmlFor="price">{mode === "trade" ? "Estimated value (USD)" : "Price (USD)"}</label>
          <input id="price" type="number" min="1" step="0.01" required placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} />
          <label className="opt" style={{ marginTop: 12 }}><input type="checkbox" checked={holo} onChange={(e) => setHolo(e.target.checked)} /> Holo</label>

          <div className="fee">
            {mode === "trade" ? (
              <>
                <div className="row"><span>Card&apos;s estimated value</span><span>{money(p)}</span></div>
                <div className="row"><span>You pay per trade</span><span>${TRADE_FEE}</span></div>
              </>
            ) : (
              <>
                <div className="row"><span>Buyer pays</span><span>{money(p)}</span></div>
                <div className="row"><span>Monster Marketplace fee (6%)</span><span>−{money(+(p * SELLER_FEE).toFixed(2))}</span></div>
                <div className="row"><span>You receive{mode === "both" ? " if sold" : ""}</span><span>{money(+(p * (1 - SELLER_FEE)).toFixed(2))}</span></div>
              </>
            )}
          </div>
          <div className="btns"><button className="btn btn-a">Publish listing</button></div>
          {done && <div className="note" role="status">Almost there: saving listings needs accounts, which is the next step we build. Your form works.</div>}
        </form>
      </div>
    </main>
  );
}
