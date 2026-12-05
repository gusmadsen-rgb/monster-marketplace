"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export default function UserMenu({ username }: { username: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  async function signOut() {
    await browserClient().auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="usermenu" ref={ref}>
      <button className="btn btn-g" onClick={() => setOpen(!open)} aria-expanded={open}>@{username} ▾</button>
      {open && (
        <div className="usermenu-list">
          <Link href="/my-listings" onClick={() => setOpen(false)}>My listings</Link>
          <Link href="/orders" onClick={() => setOpen(false)}>Orders</Link>
          <Link href="/payouts" onClick={() => setOpen(false)}>Payouts</Link>
          <button onClick={signOut}>Sign out</button>
        </div>
      )}
    </div>
  );
}
