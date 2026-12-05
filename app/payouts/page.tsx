import { redirect } from "next/navigation";
import { paymentsReady, sellerAccount } from "@/lib/payments";
import { KEEP_PROMISE } from "@/lib/sets";
import { currentUser } from "@/lib/supabase/server";

export const metadata = { title: "Payouts — Monster Marketplace" };

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await currentUser();
  if (!user) redirect("/signin?next=/payouts");
  const sp = await searchParams;
  let problem = sp.msg ?? "";
  const acct = paymentsReady ? await sellerAccount(user.id, true).catch((e) => { problem ||= String(e?.message ?? e); return null; }) : null;

  return (
    <main className="wrap narrow">
      <h1 style={{ marginTop: 28 }}>Payouts</h1>
      <p className="muted">Get paid for the cards you sell. {KEEP_PROMISE}</p>
      {problem && <div className="note error" role="alert">Something went wrong setting up payouts: {problem}</div>}
      {!paymentsReady ? (
        <div className="note error">Payouts aren&apos;t switched on yet. Please check back soon.</div>
      ) : acct?.payouts_ready ? (
        <>
          <div className="note" role="status">✓ You&apos;re all set. Buyers can pay for your cards, and your money goes to your bank once each buyer confirms their card arrived.</div>
          <form action="/api/stripe/dashboard" method="post" className="btns"><button className="btn btn-o">View payouts &amp; bank details</button></form>
        </>
      ) : (
        <>
          <div className="note">
            {acct ? (acct as { needsInfo?: boolean }).needsInfo
              ? "Stripe needs a little more information before you can be paid."
              : "You started setting up payouts but didn't finish. Pick up where you left off."
              : "Before buyers can pay you, connect a bank account. Our payment partner Stripe asks for your name, date of birth, last 4 of your SSN and bank details. Monster Marketplace never sees them."}
          </div>
          <form action="/api/stripe/connect" method="post" className="btns"><button className="btn btn-a">{acct ? "Continue setup" : "Set up payouts"}</button></form>
          <p className="muted" style={{ fontSize: 13 }}>Takes about 5 minutes. You&apos;ll come back here when you&apos;re done.</p>
        </>
      )}
    </main>
  );
}
