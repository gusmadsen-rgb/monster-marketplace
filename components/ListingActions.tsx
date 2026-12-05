"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET } from "@/lib/supabase/env";
import type { ListingMode } from "@/lib/types";

export default function ListingActions({ id, status, mode, photos }: { id: string; status: string; mode: ListingMode; photos: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function setStatus(next: string) {
    setBusy(true);
    await browserClient().from("listings").update({ status: next }).eq("id", id);
    router.refresh();
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    const supabase = browserClient();
    const marker = `/${PHOTO_BUCKET}/`;
    const paths = photos.map((u) => u.slice(u.indexOf(marker) + marker.length)).filter(Boolean);
    if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    await supabase.from("listings").delete().eq("id", id);
    router.refresh();
  }

  if (confirmDelete) {
    return (
      <div className="btns" style={{ marginTop: 0 }}>
        <span className="muted" style={{ alignSelf: "center" }}>Delete for good?</span>
        <button className="btn btn-o" disabled={busy} onClick={() => setConfirmDelete(false)}>Keep</button>
        <button className="btn btn-a" disabled={busy} onClick={remove}>Delete</button>
      </div>
    );
  }
  return (
    <div className="btns" style={{ marginTop: 0 }}>
      <Link className="btn btn-o" href={`/listing/${id}/edit`}>Edit</Link>
      {status === "active" ? (
        <button className="btn btn-o" disabled={busy} onClick={() => setStatus(mode === "trade" ? "traded" : "sold")}>
          Mark {mode === "trade" ? "traded" : "sold"}
        </button>
      ) : (
        <button className="btn btn-o" disabled={busy} onClick={() => setStatus("active")}>Relist</button>
      )}
      <button className="btn btn-o" disabled={busy} onClick={() => setConfirmDelete(true)}>Delete</button>
    </div>
  );
}
