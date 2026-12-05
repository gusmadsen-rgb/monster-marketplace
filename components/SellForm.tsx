"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CardArt from "@/components/CardArt";
import { money } from "@/lib/listings";
import { suggestPrice } from "@/lib/pricing";
import { CONDITIONS, FEE_PERCENT, GRADERS, GRADES, KEEP_PROMISE, SELLER_FEE, SETS, TRADE_FEE, TRADE_PROMISE, gradeExists } from "@/lib/sets";
import { browserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET } from "@/lib/supabase/env";
import type { Energy, Listing, ListingMode } from "@/lib/types";

const GRADE_OPTIONS = ["Raw", ...GRADERS.flatMap((c) => GRADES.filter((g) => g !== "≤7" && gradeExists(c, g)).map((g) => `${c} ${g}`))];
const ENERGIES: Energy[] = ["Fire", "Water", "Grass", "Electric", "Psychic", "Dragon", "Dark"];
const MAX_PHOTOS = 6;
const MAX_BYTES = 5 * 1024 * 1024;

type Lookup =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "found"; name: string; market: number; holo: boolean }
  | { state: "missing"; reason: string };

/** A photo already saved (url) or a new one picked from the device (file). */
type Photo = { url: string; file?: File };

/**
 * New listing when `initial` is absent; editing an existing listing otherwise.
 * userId is null in preview mode (no database connected).
 */
export default function SellForm({ userId, initial }: { userId: string | null; initial?: Listing }) {
  const router = useRouter();
  const editing = Boolean(initial);
  const [mode, setMode] = useState<ListingMode>(initial?.mode ?? "sale");
  const [name, setName] = useState(initial?.name ?? "");
  const [setName_, setSetName] = useState(initial?.set_name ?? SETS[0].name);
  const [number, setNumber] = useState(initial && !initial.sealed ? initial.card_number : "");
  const [condition, setCondition] = useState(initial?.condition ?? "Near Mint");
  const [grade, setGrade] = useState(initial?.grade ?? "Raw");
  const [energy, setEnergy] = useState<Energy>(initial?.energy ?? "Electric");
  const [sealed, setSealed] = useState(initial?.sealed ?? false);
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [photos, setPhotos] = useState<Photo[]>((initial?.photos ?? []).map((url) => ({ url })));
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const p = Math.max(0, Number(price) || 0);
  const holo = lookup.state === "found" ? lookup.holo : (initial?.holo ?? false);

  // Free the temporary preview addresses of newly picked photos when they're removed.
  useEffect(() => () => photos.forEach((ph) => ph.file && URL.revokeObjectURL(ph.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Look up the market price once the set and card number are filled in (short pause so we don't search on every keystroke).
  useEffect(() => {
    if (sealed || !number.trim() || name.trim().length < 2) { setLookup({ state: "idle" }); return; }
    setLookup({ state: "loading" });
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/price?set=${encodeURIComponent(setName_)}&number=${encodeURIComponent(number)}&name=${encodeURIComponent(name.trim())}`, { signal: ctrl.signal });
        const d = await res.json();
        setLookup(d.found ? { state: "found", name: d.name, market: d.market, holo: d.holo } : { state: "missing", reason: d.reason });
      } catch {
        if (!ctrl.signal.aborted) setLookup({ state: "missing", reason: "unavailable" });
      }
    }, 900);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [setName_, number, name, sealed]);

  const suggestion = lookup.state === "found" ? suggestPrice(lookup.market, condition, grade) : null;

  function addFiles(list: FileList | null) {
    setError("");
    const picked = Array.from(list ?? []);
    const okType = (f: File) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= MAX_BYTES;
    const bad = picked.find((f) => !okType(f));
    if (bad) setError(`"${bad.name}" can't be used. Photos must be JPG, PNG or WebP and under 5 MB.`);
    const added = picked.filter(okType).map((file) => ({ url: URL.createObjectURL(file), file }));
    setPhotos((cur) => [...cur, ...added].slice(0, MAX_PHOTOS));
  }

  function removePhoto(i: number) {
    const ph = photos[i];
    if (ph.file) URL.revokeObjectURL(ph.url);
    setPhotos(photos.filter((_, j) => j !== i));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!userId) { setError("Saving listings needs the database to be connected."); return; }
    const supabase = browserClient();
    setBusy(true);
    try {
      // 1. Upload any newly added photos into the seller's own folder.
      const urls: string[] = [];
      for (const ph of photos) {
        if (!ph.file) { urls.push(ph.url); continue; }
        const ext = ph.file.type.split("/")[1].replace("jpeg", "jpg");
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, ph.file, { contentType: ph.file.type });
        if (error) throw new Error(`A photo didn't upload (${error.message}). Please try again.`);
        urls.push(supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl);
      }
      const row = {
        name: name.trim(),
        set_name: setName_,
        card_number: sealed ? "Sealed" : number.trim(),
        energy,
        condition,
        grade: sealed ? "Raw" : grade,
        price: p,
        holo: sealed ? false : holo,
        sealed,
        mode,
        photos: urls,
      };
      // 2. Save the listing.
      let id = initial?.id;
      if (initial) {
        const { error } = await supabase.from("listings").update(row).eq("id", initial.id);
        if (error) throw error;
        // Clean up photos the seller removed while editing.
        const marker = `/${PHOTO_BUCKET}/`;
        const gone = initial.photos.filter((u) => !urls.includes(u)).map((u) => u.slice(u.indexOf(marker) + marker.length));
        if (gone.length) await supabase.storage.from(PHOTO_BUCKET).remove(gone);
      } else {
        const { data, error } = await supabase.from("listings").insert({ ...row, seller_id: userId }).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      router.push(`/listing/${id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="detail form">
      <div>
        <div className="thumb">
          {photos[0]
            // eslint-disable-next-line @next/next/no-img-element
            ? <img className="photo" src={photos[0].url} alt="Cover photo preview" />
            : <CardArt name={name || "Your card"} setName={setName_} number={sealed ? "Sealed" : number} hp={null} energy={energy} holo={holo} sealed={sealed} />}
        </div>
        <p className="muted">{photos.length ? "The first photo is the cover buyers see." : "Add photos of the front and back. Until then, buyers see this drawing."}</p>
      </div>
      <form onSubmit={submit}>
        <h1>{editing ? "Edit listing" : "List a card"}</h1>
        <label className="lbl">I want to</label>
        <div className="seg">
          {(["sale", "trade", "both"] as const).map((m) => (
            <label key={m}><input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />{m === "sale" ? "Sell" : m === "trade" ? "Trade" : "Either"}</label>
          ))}
        </div>

        <label className="lbl">Photos <span className="muted">(up to {MAX_PHOTOS}, front and back recommended)</span></label>
        <div className="uploads">
          {photos.map((ph, i) => (
            <figure key={ph.url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ph.url} alt={`Photo ${i + 1}`} />
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => removePhoto(i)}>✕</button>
            </figure>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="dropzone" aria-label="Add photos">+
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>

        <label className="opt" style={{ marginTop: 14 }}><input type="checkbox" checked={sealed} onChange={(e) => setSealed(e.target.checked)} /> This is sealed product (pack, box or tin)</label>
        <div className="two">
          <div><label className="lbl" htmlFor="set">Set</label>
            <select id="set" value={setName_} onChange={(e) => setSetName(e.target.value)}>{SETS.map((s) => <option key={s.name}>{s.name}</option>)}</select></div>
          {!sealed && <div><label className="lbl" htmlFor="num">Card number</label>
            <input id="num" maxLength={20} placeholder="e.g. 4/102" value={number} onChange={(e) => setNumber(e.target.value)} /></div>}
        </div>
        <label className="lbl" htmlFor="name">{sealed ? "Product name" : "Card name"}</label>
        <input id="name" required maxLength={80} placeholder={sealed ? "e.g. Chaos Rising booster box" : "e.g. Charizard"} value={name} onChange={(e) => setName(e.target.value)} />
        {lookup.state === "found" && name.trim() !== lookup.name && (
          <button type="button" className="linkbtn" onClick={() => setName(lookup.name)}>Use “{lookup.name}”</button>
        )}
        <div className="two">
          <div><label className="lbl" htmlFor="condition">Condition</label>
            <select id="condition" value={condition} onChange={(e) => setCondition(e.target.value)}>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></div>
          {!sealed && <div><label className="lbl" htmlFor="grade">Grading</label>
            <select id="grade" value={grade} onChange={(e) => setGrade(e.target.value)}>{GRADE_OPTIONS.map((g) => <option key={g}>{g}</option>)}</select></div>}
        </div>

        {!sealed && (
          <div className="suggest" aria-live="polite">
            {lookup.state === "idle" && <span className="muted">Enter the card name, set and card number to see a suggested price.</span>}
            {lookup.state === "loading" && <span className="muted">Looking up market price…</span>}
            {lookup.state === "missing" && (
              <span className="muted">
                {lookup.reason === "unavailable" || lookup.reason === "not-configured" ? "Price lookup isn't responding right now. You can still set your own price."
                  : lookup.reason === "sign-in" ? "Sign in again to see suggested prices."
                  : lookup.reason === "no-price" ? "TCGplayer has this card but no recent sales to base a price on. Set your own price."
                  : "We couldn't find that card in this set on TCGplayer. Check the name and number (printed in the bottom corner, like 4/102), or set your own price."}
              </span>
            )}
            {lookup.state === "found" && suggestion && (
              <>
                <div className="suggest-top">
                  <div>
                    <div className="muted" style={{ fontSize: 13 }}>Suggested price{suggestion.rough ? " (rough estimate)" : ""}</div>
                    <div className="suggest-price">{money(suggestion.price)}</div>
                  </div>
                  <button type="button" className="btn btn-o" onClick={() => setPrice(String(suggestion.price))}>Use this price</button>
                </div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {lookup.name}: market price {money(lookup.market)} (ungraded, Near Mint, TCGplayer). {suggestion.basis}.
                  {suggestion.rough && " Check recent graded sales before pricing."}
                </div>
              </>
            )}
          </div>
        )}

        <div className="two">
          <div><label className="lbl" htmlFor="price">{mode === "trade" ? "Estimated value (USD)" : "Price (USD)"}</label>
            <input id="price" type="number" min="0.01" max="1000000" step="0.01" required placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
          {!photos.length && <div><label className="lbl" htmlFor="energy">Drawing color</label>
            <select id="energy" value={energy} onChange={(e) => setEnergy(e.target.value as Energy)}>{ENERGIES.map((t) => <option key={t}>{t}</option>)}</select></div>}
        </div>

        <div className="fee">
          {mode === "trade" ? (
            <>
              <div className="promise">{TRADE_PROMISE}</div>
              <div className="row"><span>Card&apos;s estimated value</span><span>{money(p)}</span></div>
              <div className="row"><span>You pay per completed trade</span><span>${TRADE_FEE}</span></div>
            </>
          ) : (
            <>
              <div className="promise">{KEEP_PROMISE}</div>
              <div className="row"><span>Buyer pays</span><span>{money(p)}</span></div>
              <div className="row"><span>Monster Marketplace fee ({FEE_PERCENT})</span><span>−{money(+(p * SELLER_FEE).toFixed(2))}</span></div>
              <div className="row"><span>You receive{mode === "both" ? " if sold" : ""}</span><span>{money(+(p * (1 - SELLER_FEE)).toFixed(2))}</span></div>
              {mode === "both" && <div className="muted" style={{ fontSize: 13, paddingTop: 6 }}>If you trade it instead: flat ${TRADE_FEE} fee.</div>}
            </>
          )}
        </div>
        {error && <div className="note error" role="alert">{error}</div>}
        <div className="btns">
          <button className="btn btn-a" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Publish listing"}</button>
          {editing && <button type="button" className="btn btn-o" disabled={busy} onClick={() => router.back()}>Cancel</button>}
        </div>
        {!userId && <div className="note">Preview mode: connect the database to publish listings.</div>}
      </form>
    </div>
  );
}
