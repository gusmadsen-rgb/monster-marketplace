import Link from "next/link";
import { SETS } from "@/lib/sets";
import { hasSupabase } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";
import UserMenu from "./UserMenu";

export function Logo() {
  return (
    <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true">
      <g stroke="#17131c" strokeWidth="2">
        <rect x="4" y="8" width="18" height="26" rx="3" fill="#4f7dff" transform="rotate(-16 13 21)" />
        <rect x="22" y="8" width="18" height="26" rx="3" fill="#9fd0ff" transform="rotate(16 31 21)" />
        <rect x="13" y="4" width="18" height="27" rx="3" fill="#ffd60a" />
      </g>
      <path d="M22 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" stroke="#17131c" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

// A plain form that submits to the home page, so search works even before JavaScript loads.
export default async function Header() {
  const user = await currentUser();
  return (
    <>
      <header className="site-header">
        <div className="wrap top">
          <Link className="logo" href="/" aria-label="Monster Marketplace home">
            <Logo />
            <span>Monster Marketplace<small>Buy, sell and trade cards</small></span>
          </Link>
          <form className="search" action="/" role="search">
            <select name="set" aria-label="Search in set" defaultValue="">
              <option value="">All sets</option>
              {SETS.map((s) => <option key={s.name}>{s.name}</option>)}
            </select>
            <input name="q" placeholder="Search cards, sets, grades…" aria-label="Search" />
            <button>Search</button>
          </form>
          <div className="acts">
            {user ? <UserMenu username={user.username} /> : hasSupabase && <Link className="btn btn-g" href="/signin">Sign in</Link>}
            <Link className="btn btn-y" href="/sell">+ <span className="sell-txt">List a card</span></Link>
          </div>
        </div>
      </header>
      <div className="foil" />
    </>
  );
}
