# Monster Marketplace

A marketplace where collectors buy, sell and trade trading cards, organised by set.
Sellers keep 85% of every sale (15% platform fee); trades cost a flat $4 per trader, every trade.

## Run it on your computer

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Without database keys the site runs in **preview mode** with example listings.

## Connect the database (Supabase)

1. Create a free project at supabase.com.
2. In the project: SQL Editor → New query → paste `supabase/schema.sql` → Run. Then do the same with `supabase/02_accounts_and_photos.sql`.
3. Copy `.env.example` to `.env.local` and fill in the two values from Project Settings → API.

## What's built

- Browse by set (every English set, newest first), condition, grading company + grade, price
- Buy / Trade / Buy-or-trade sections
- Search, sorting, shareable filter links
- Listing pages and the "List a card" form with the fee calculator
- Suggested prices from TCGplayer market data (via tcgcsv.com), adjusted for condition and grade

- Accounts: sign up, sign in, sign out
- Listing cards with up to 6 photos, saved to the database
- My listings: mark sold / traded, relist, delete

## Next up

1. Stripe Connect checkout that takes the 15% fee automatically
3. Trade offers, messaging, ratings
