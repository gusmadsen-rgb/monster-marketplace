# Monster Marketplace

A marketplace where collectors buy, sell and trade trading cards, organised by set.
Sellers pay a 6% fee on sales; trades cost a flat $1 per trader.

## Run it on your computer

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Without database keys the site runs in **preview mode** with example listings.

## Connect the database (Supabase)

1. Create a free project at supabase.com.
2. In the project: SQL Editor → New query → paste `supabase/schema.sql` → Run.
3. Copy `.env.example` to `.env.local` and fill in the two values from Project Settings → API.

## What's built

- Browse by set (every English set, newest first), condition, grading company + grade, price
- Buy / Trade / Buy-or-trade sections
- Search, sorting, shareable filter links
- Listing pages and the "List a card" form with the fee calculator

## Next up

1. Accounts (sign up / sign in) and saving listings with photos
2. Stripe Connect checkout that takes the 6% fee automatically
3. Trade offers, messaging, ratings
