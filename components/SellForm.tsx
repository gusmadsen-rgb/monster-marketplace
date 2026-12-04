"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CardArt from "@/components/CardArt";
import { money } from "@/lib/listings";
import { CONDITIONS, GRADERS, GRADES, SELLER_FEE, SETS, TRADE_FEE, gradeExists } from "@/lib/sets";
import { browserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET } from "@/lib/supabase/env";
import type { Energy, ListingMode } from "@/lib/types";

const GRADE_OPTIONS = ["Raw", ...GRADERS.flatMap((c) => GRADES.filter((g) => g !== "≤7" && gradeExists(c, g)).map((g) => `${c} ${g}`))];
const ENERGIES: Energy[] = ["Fire", "Water", "Grass", "Electric", "Psychic", "Dragon", "Dark"];
const MAX_PHOTOS = 6;
const MAX_BYTES = 5 * 1024 * 1024;

/** userId is null in preview mode (no database connected). */
export default function SellForm({ userId }: { userId: string | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<ListingMode>("sale");
  const [name, setName] = useState("");
  const [setName_, setSetName] = useState(SETS[0].name);
  const [number, setNumber] = useState("");
  const [energy, setEnergy] = useState<Energy>("Electric");
  const [holo, setHolo] = useState(false);
  const [sealed, setSealed] = useState(false);
  const [price, setPrice] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const p = Math.max(0, Number(price) || 0);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  function addFiles(list: FileList | null) {
    setError("");
    const picked = Array.from(list ?? []);
    const bad = picked.find((f) => !/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > MAX_BYTES);
    if (bad) setError(`"${bad.name}" can't be used. Photos must be JPG, PNG or WebP and under 5 MB.`);
    const ok = picked.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= MAX_BYTES);
    setFiles((cur) => [...cur, ...ok].slice(0, MAX_PHOTOS));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!userId) { setError("Saving listings needs the database to be connected."); return; }
    const fd = new FormData(e.currentTarget);
    const supabase = browserClient();
    setBusy(true);
    try {
      // 1. Upload photos into the seller's own folder.
      const photos: string[] = [];
      for (const file of files) {
        const ext = file.type.split("/")[1].replace("jpeg", "jpg");
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type });
        if (error) throw new Error(`A photo didn't upload (${error.message}). Please try again.`);
        photos.push(supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl);
      }
      // 2. Save the listing.
      const { data, error } = await supabase.from("listings").insert({
        seller_id: userId,
        name: name.trim(),
        set_name: setName_,
        card_number: sealed ? "Sealed" : number.trim(),
        energy,
        condition: String(fd.get("condition")),
        grade: sealed ? "Raw" : String(fd.get("grade")),
        price: p,
        holo,
        sealed,
        mode,
        photos,
      }).select("id").single();
      if (error) throw error;
      router.push(`/listing/${data.id}`);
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
          {previews[0]
            // eslint-disable-next-line @next/next/no-img-element
            ? <img className="photo" src={previews[0]} alt="Cover photo preview" />
            : <CardArt name={name || "Your card"} setName={setName_} number={sealed ? "Sealed" : number} hp={null} energy={energy} holo={holo} sealed={sealed} />}
        </div>
        <p className="muted">{previews.length ? "The first photo is the cover buyers see." : "Add photos of the front and back. Until then, buyers see this drawing."}</p>
      </div>
      <form onSubmit={submit}>
        <h1>List a card</h1>
        <label className="lbl">I want to</label>
        <div className="seg">
          {(["sale", "trade", "both"] as const).map((m) => (
            <label key={m}><input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />{m === "sale" ? "Sell" : m === "trade" ? "Trade" : "Either"}</label>
          ))}
        </div>

        <label className="lbl">Photos <span className="muted">(up to {MAX_PHOTOS}, front and back recommended)</span></label>
        <div className="uploads">
          {previews.map((src, i) => (
            <figure key={src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}`} />
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>✕</button>
            </figure>
          ))}
          {files.length < MAX_PHOTOS && (
            <label className="dropzone" aria-label="Add photos">+
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>

        <label className="lbl" htmlFor="name">Card name</label>
        <input id="name" required maxLength={80} placeholder={sealed ? "e.g. Chaos Rising booster box" : "e.g. Charizard"} value={name} onChange={(e) => setName(e.target.value)} />
        <label className="opt" style={{ marginTop: 10 }}><input type="checkbox" checked={sealed} onChange={(e) => setSealed(e.target.checked)} /> This is sealed product (pack, box or tin)</label>
        <div className="two">
          <div><label className="lbl" htmlFor="set">Set</label>
            <select id="set" value={setName_} onChange={(e) => setSetName(e.target.value)}>{SETS.map((s) => <option key={s.name}>{s.name}</option>)}</select></div>
          {!sealed && <div><label className="lbl" htmlFor="num">Card number</label>
            <input id="num" maxLength={20} placeholder="e.g. 4/102" value={number} onChange={(e) => setNumber(e.target.value)} /></div>}
        </div>
        <div className="two">
          <div><label className="lbl" htmlFor="condition">Condition</label>
            <select id="condition" name="condition" defaultValue="Near Mint">{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></div>
          {!sealed && <div><label className="lbl" htmlFor="grade">Grading</label>
            <select id="grade" name="grade">{GRADE_OPTIONS.map((g) => <option key={g}>{g}</option>)}</select></div>}
        </div>
        <div className="two">
          <div><label className="lbl" htmlFor="price">{mode === "trade" ? "Estimated value (USD)" : "Price (USD)"}</label>
            <input id="price" type="number" min="0.01" max="1000000" step="0.01" required placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
          {!previews.length && <div><label className="lbl" htmlFor="energy">Drawing color</label>
            <select id="energy" value={energy} onChange={(e) => setEnergy(e.target.value as Energy)}>{ENERGIES.map((t) => <option key={t}>{t}</option>)}</select></div>}
        </div>
        {!sealed && <label className="opt" style={{ marginTop: 12 }}><input type="checkbox" checked={holo} onChange={(e) => setHolo(e.target.checked)} /> Holo</label>}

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
        {error && <div className="note error" role="alert">{error}</div>}
        <div className="btns"><button className="btn btn-a" disabled={busy}>{busy ? "Publishing…" : "Publish listing"}</button></div>
        {!userId && <div className="note">Preview mode: connect the database to publish listings.</div>}
      </form>
    </div>
  );
}
