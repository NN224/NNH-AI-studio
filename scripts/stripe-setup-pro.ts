#!/usr/bin/env tsx
/**
 * Stripe setup for per-location Pro pricing.
 *
 * Creates the "NNH Pro — per location" product and two graduated tiered prices
 * ($19 first location + $12 each additional, monthly; $190 + $120 yearly).
 * Idempotent: prices are found by lookup_key and reused when they already exist.
 *
 * Usage:
 *   npx tsx scripts/stripe-setup-pro.ts           # dry run, prints the plan
 *   npx tsx scripts/stripe-setup-pro.ts --apply   # creates missing objects
 */

import { config } from "dotenv";
import Stripe from "stripe";

config({ path: ".env.local" });

const PRODUCT_NAME = "NNH Pro — per location";

interface PriceSpec {
  interval: "month" | "year";
  lookupKey: string;
  envName: string;
  tiers: Stripe.PriceCreateParams.Tier[];
}

const PRICE_SPECS: PriceSpec[] = [
  {
    interval: "month",
    lookupKey: "nnh_pro_location_monthly",
    envName: "NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY",
    tiers: [
      { up_to: 1, unit_amount: 1900 },
      { up_to: "inf", unit_amount: 1200 },
    ],
  },
  {
    interval: "year",
    lookupKey: "nnh_pro_location_yearly",
    envName: "NEXT_PUBLIC_STRIPE_PRICE_PRO_YEARLY",
    tiers: [
      { up_to: 1, unit_amount: 19000 },
      { up_to: "inf", unit_amount: 12000 },
    ],
  },
];

function describeMode(key: string): string {
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "LIVE";
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "TEST";
  return "UNKNOWN";
}

function describeTiers(tiers: Stripe.PriceCreateParams.Tier[]): string {
  return tiers
    .map(
      (t) =>
        `up_to ${String(t.up_to)} @ ${(Number(t.unit_amount) / 100).toFixed(2)} USD`,
    )
    .join(", ");
}

async function findPricesByLookupKey(
  stripe: Stripe,
): Promise<Map<string, Stripe.Price>> {
  const result = await stripe.prices.list({
    lookup_keys: PRICE_SPECS.map((spec) => spec.lookupKey),
    active: true,
    limit: PRICE_SPECS.length,
  });
  return new Map(
    result.data
      .filter((price) => price.lookup_key !== null)
      .map((price) => [price.lookup_key as string, price]),
  );
}

function productIdOf(price: Stripe.Price): string {
  return typeof price.product === "string" ? price.product : price.product.id;
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const secretKey = (process.env.STRIPE_SECRET_KEY ?? "").trim();

  if (secretKey === "") {
    console.error("❌ STRIPE_SECRET_KEY is not set (.env.local)");
    process.exit(1);
  }

  console.log(`🔑 Stripe mode: ${describeMode(secretKey)}`);
  console.log(
    apply
      ? "🚀 Mode: --apply (will create missing objects)\n"
      : "🧪 Mode: dry run (pass --apply to create)\n",
  );

  const stripe = new Stripe(secretKey);
  const existing = await findPricesByLookupKey(stripe);

  const existingProductId = [...existing.values()].map(productIdOf)[0] ?? null;
  const missing = PRICE_SPECS.filter((spec) => !existing.has(spec.lookupKey));

  for (const spec of PRICE_SPECS) {
    const price = existing.get(spec.lookupKey);
    if (price) {
      console.log(
        `✅ ${spec.lookupKey} exists: ${price.id} (product ${productIdOf(price)})`,
      );
    } else {
      console.log(
        `➕ ${spec.lookupKey} missing: would create ${spec.interval}ly graduated price [${describeTiers(spec.tiers)}]`,
      );
    }
  }

  if (missing.length > 0 && existingProductId === null) {
    console.log(`➕ Product "${PRODUCT_NAME}" would be created`);
  }

  if (!apply) {
    if (missing.length > 0)
      console.log("\nDry run only. Re-run with --apply to create.");
    printEnvLines(existing);
    return;
  }

  let productId = existingProductId;
  if (missing.length > 0 && productId === null) {
    const product = await stripe.products.create({ name: PRODUCT_NAME });
    productId = product.id;
    console.log(`\n🆕 Created product ${productId}`);
  }

  const created = new Map(existing);
  for (const spec of missing) {
    const price = await stripe.prices.create({
      product: productId as string,
      currency: "usd",
      billing_scheme: "tiered",
      tiers_mode: "graduated",
      tiers: spec.tiers,
      recurring: { interval: spec.interval },
      lookup_key: spec.lookupKey,
      transfer_lookup_key: true,
    });
    created.set(spec.lookupKey, price);
    console.log(`🆕 Created ${spec.lookupKey}: ${price.id}`);
  }

  printEnvLines(created);
}

function printEnvLines(prices: Map<string, Stripe.Price>): void {
  console.log("\nEnv lines to add (.env.local and the hosting provider):");
  for (const spec of PRICE_SPECS) {
    const id = prices.get(spec.lookupKey)?.id ?? "<not created yet>";
    console.log(`${spec.envName}=${id}`);
  }
}

main().catch((error: unknown) => {
  console.error(
    "❌ Stripe setup failed:",
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});
