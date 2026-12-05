"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { hasSupabase } from "@/lib/supabase/env";

const USERNAME = /^[A-Za-z0-9_]{3,24}$/;

/** Turns Supabase's technical errors into plain sentences. */
function friendly(message: string) {
  if (/invalid login credentials/i.test(message)) return "That email and password don't match. Check them and try again.";
  if (/already registered|already exists/i.test(message)) return "There's already an account with that email. Try signing in instead.";
  if (/database error saving new user/i.test(message)) return "That username was just taken. Please pick another.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email first. Check your inbox for the link.";
  if (/rate limit/i.test(message)) return "Too many tries in a short time. Wait a few minutes and try again.";
  if (/password/i.test(message)) return "Passwords need at least 6 characters.";
  return message;
}

export default function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/";
  const [mode, setMode] = useState<"in" | "up">(params.get("mode") === "up" ? "up" : "in");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPw, setShowPw] = useState(false);

  if (!hasSupabase) return <p>Accounts open once the database is connected.</p>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")).trim();
    const password = String(fd.get("password"));
    const supabase = browserClient();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const username = String(fd.get("username")).trim();
        const location = String(fd.get("location") ?? "").trim();
        if (!USERNAME.test(username)) throw new Error("Usernames are 3–24 letters, numbers or underscores, with no spaces.");
        const { data: taken } = await supabase.from("profiles").select("id").ilike("username", username).maybeSingle();
        if (taken) throw new Error("That username is taken. Please pick another.");
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username, location }, emailRedirectTo: `${window.location.origin}${next}` },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice("Almost done! We sent a confirmation link to your email. Click it, then come back and sign in.");
          setMode("in");
          return;
        }
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>{mode === "in" ? "Sign in" : "Create your account"}</h1>
      <p className="muted" style={{ fontSize: 15, marginTop: 0 }}>
        {mode === "in" ? "Welcome back, collector." : "Free to join. You only pay a fee when you sell or trade."}
      </p>
      {mode === "up" && (
        <>
          <label className="lbl" htmlFor="username">Username</label>
          <input id="username" name="username" required autoComplete="username" placeholder="e.g. kantokid" />
          <label className="lbl" htmlFor="location">City and state <span className="muted">(optional, shown to buyers)</span></label>
          <input id="location" name="location" autoComplete="address-level2" placeholder="e.g. Austin, TX" />
        </>
      )}
      <label className="lbl" htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" />
      <label className="lbl" htmlFor="password">Password</label>
      <div className="pw">
        <input id="password" name="password" type={showPw ? "text" : "password"} required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} />
        <button type="button" className="pw-eye" onClick={() => setShowPw(!showPw)} aria-label={showPw ? "Hide password" : "Show password"} aria-pressed={showPw} title={showPw ? "Hide password" : "Show password"}>
          {showPw ? (
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.4 10.4 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3.1 4.3M6.2 6.2A13.4 13.4 0 0 0 2 12c1 2.5 5 7 10 7a9.9 9.9 0 0 0 4.1-.9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          )}
        </button>
      </div>
      {error && <div className="note error" role="alert">{error}</div>}
      {notice && <div className="note" role="status">{notice}</div>}
      <div className="btns">
        <button className="btn btn-a" disabled={busy} style={{ width: "100%" }}>
          {busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
        </button>
      </div>
      <p className="muted" style={{ textAlign: "center", fontSize: 14 }}>
        {mode === "in" ? "New here? " : "Already have an account? "}
        <button type="button" className="linkbtn" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); }}>
          {mode === "in" ? "Create an account" : "Sign in"}
        </button>
      </p>
      <p className="muted" style={{ textAlign: "center", fontSize: 13 }}><Link href="/">← Back to browsing</Link></p>
    </form>
  );
}
