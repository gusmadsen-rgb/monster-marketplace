import "server-only";
import Stripe from "stripe";

export const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);
let client: Stripe | null = null;

/** Stripe, using the secret key saved in Vercel. Null when it isn't set up. */
export function stripe() {
  if (!hasStripe) return null;
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY!);
  return client;
}

export const cents = (dollars: number) => Math.round(dollars * 100);
