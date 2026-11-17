#!/usr/bin/env tsx
/**
 * Seed the demo account: one fictional Google account (google_accounts.is_demo) with five
 * fictional Dubai venues, their reviews, posts, photos and performance numbers, for filming.
 * Run: DEMO_SEED_CONFIRM=yes bun scripts/seed-demo-account.ts   (or npx tsx ...)
 * Env: DEMO_EMAIL (default demo@nnh.ae), DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL,
 *      SUPABASE_SERVICE_ROLE_KEY (.env.local). Photos: scripts/demo-assets/<slug>/{logo,cover,1..6}.jpg
 * Idempotent: removes the demo profile's demo Google account (and with it every venue row) and
 * its stored photos, then recreates them. Never touches another profile; sets no password.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  businessDna,
  googleAccounts,
  locationPerformanceCache,
  locations,
  notificationPreferences,
  notificationSettings,
  posts,
  profiles,
  reviews,
  suggestedPosts,
} from "@/lib/db/schema";
import { createSmartDefaultDNA } from "@/lib/business-dna/extractors";
import { storedLocationToGoogle } from "@/lib/business-dna/stored-location";
import { isOwnerEmail } from "@/lib/config/owner";
import { DEMO_ACCESS_TOKEN } from "@/lib/google/demo-responses";
import { buildReviews, reviewTotals } from "./demo-data/build-reviews";
import { uploadVenuePhotos, removeStoredPhotos } from "./demo-data/seed-media";
import {
  DEMO_GOOGLE_ACCOUNT_ID,
  googleLocationIdOf,
  locationRow,
  performanceCacheRow,
  postRows,
  reviewRows,
} from "./demo-data/seed-rows";
import type { VenueFixture } from "./demo-data/types";
import { DEMO_VENUES } from "./demo-data/venues";

config({ path: ".env.local" });

const say = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

function adminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.",
    );
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function ensureAuthUser(
  supabase: SupabaseClient,
  email: string,
): Promise<{ id: string; created: boolean }> {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw new Error(`Listing users failed: ${error.message}`);
    const found = data.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase(),
    );
    if (found) return { id: found.id, created: false };
    if (data.users.length < 1000) break;
  }
  // No password is set: the owner gets a set-password link from the reviewer.
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
  });
  if (error || !data.user)
    throw new Error(`Creating ${email} failed: ${error?.message ?? "no user"}`);
  say(`Created auth user ${email}`);
  return { id: data.user.id, created: true };
}

/**
 * Refuses a profile that pays through Stripe or holds a real Google account, and an existing
 * user that is not yet the demo profile unless DEMO_SEED_ADOPT_EXISTING=yes.
 */
async function assertDemoProfile(
  profileId: string,
  email: string,
  created: boolean,
): Promise<void> {
  if (isOwnerEmail(email))
    throw new Error(
      `${email} is the owner account; choose another DEMO_EMAIL.`,
    );
  const [profile] = await db
    .select({
      stripe: profiles.stripeSubscriptionId,
      fullName: profiles.fullName,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId));
  if (profile?.stripe)
    throw new Error(`${email} has a Stripe subscription; refusing.`);
  const isDemoAlready = profile?.fullName === "Demo Venues";
  if (
    !created &&
    profile !== undefined &&
    !isDemoAlready &&
    process.env.DEMO_SEED_ADOPT_EXISTING !== "yes"
  ) {
    throw new Error(
      `${email} is an existing account that is not the demo profile; set DEMO_SEED_ADOPT_EXISTING=yes only if it is yours to turn into the demo.`,
    );
  }
  const real = await db
    .select({ id: googleAccounts.id })
    .from(googleAccounts)
    .where(
      and(
        eq(googleAccounts.profileId, profileId),
        eq(googleAccounts.isDemo, false),
      ),
    );
  if (real.length > 0)
    throw new Error(`${email} has a real Google account connected; refusing.`);
}

async function removeOldDemo(
  supabase: SupabaseClient,
  profileId: string,
): Promise<void> {
  const old = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(googleAccounts.profileId, profileId),
        eq(googleAccounts.isDemo, true),
      ),
    );
  await removeStoredPhotos(
    supabase,
    old.map((l) => l.id),
  );
  // Cascades to locations and everything under them (reviews, posts, media, DNA, cache).
  const removed = await db
    .delete(googleAccounts)
    .where(
      and(
        eq(googleAccounts.profileId, profileId),
        eq(googleAccounts.isDemo, true),
      ),
    )
    .returning({ id: googleAccounts.id });
  say(
    `Removed ${removed.length} old demo Google account(s) and ${old.length} location(s)`,
  );
}

async function upsertProfile(
  profileId: string,
  email: string,
  now: Date,
): Promise<void> {
  const until = new Date(now);
  until.setUTCFullYear(until.getUTCFullYear() + 3);
  until.setUTCHours(23, 59, 59, 999);
  // The same fields grantPlanAction (app/actions/owner/plan-grants.ts) writes for Agency.
  const plan = {
    subscriptionTier: "agency" as const,
    paidLocations: 0,
    manualPlanUntil: until,
  };
  const fields = {
    email,
    fullName: "Demo Venues",
    onboardingCompleted: true,
    syncPausedAt: null,
    ...plan,
    updatedAt: now,
  };
  await db
    .insert(profiles)
    .values({ id: profileId, ...fields })
    .onConflictDoUpdate({ target: profiles.id, set: fields });
  const settings = {
    urgentReviews: ["in-app"],
    newReviews: ["in-app"],
    dailyDigest: false,
    weeklyReport: false,
    updatedAt: now,
  };
  await db
    .insert(notificationSettings)
    .values({ userId: profileId, ...settings })
    .onConflictDoUpdate({ target: notificationSettings.userId, set: settings });
  await db
    .delete(notificationPreferences)
    .where(eq(notificationPreferences.profileId, profileId));
  await db
    .insert(notificationPreferences)
    .values({ profileId, emailEnabled: false, dailyDigestEnabled: false });
}

async function insertDemoAccount(
  profileId: string,
  email: string,
  now: Date,
): Promise<string> {
  const [account] = await db
    .insert(googleAccounts)
    .values({
      profileId,
      googleAccountId: DEMO_GOOGLE_ACCOUNT_ID,
      googleEmail: email,
      accessToken: DEMO_ACCESS_TOKEN,
      refreshToken: DEMO_ACCESS_TOKEN,
      tokenExpiresAt: null,
      status: "connected",
      isDemo: true,
      lastLocationsSyncAt: now,
      lastSyncLocationCount: DEMO_VENUES.length,
      lastSyncUnimportedCount: 0,
    })
    .returning({ id: googleAccounts.id });
  // Stored as plain text (not a secret): decryptToken passes it through on every machine,
  // whatever GOOGLE_TOKEN_ENCRYPTION_KEY the server has.
  await db.execute(
    sql`update google_accounts set access_token = ${DEMO_ACCESS_TOKEN}, refresh_token = ${DEMO_ACCESS_TOKEN} where id = ${account.id}`,
  );
  return account.id;
}

async function seedVenue(
  supabase: SupabaseClient,
  v: VenueFixture,
  accountId: string,
  now: Date,
): Promise<string> {
  const list = buildReviews(v.slug, v.reviews, now);
  const row = locationRow(v, accountId, now, reviewTotals(list));
  const [loc] = await db
    .insert(locations)
    .values(row)
    .returning({ id: locations.id });
  const photos = await uploadVenuePhotos(supabase, v, loc.id);
  const rows = reviewRows(v, loc.id, list);
  for (let i = 0; i < rows.length; i += 100)
    await db.insert(reviews).values(rows.slice(i, i + 100));
  await db.insert(posts).values(postRows(v, loc.id, now, photos.gallery));
  const stored = {
    locationName: v.name,
    primaryCategory: v.primaryCategory.displayName,
    primaryCategoryId: v.primaryCategory.id,
    additionalCategories: row.additionalCategories,
    phone: v.phone,
    websiteUrl: v.website,
    address: row.address,
    regularHours: row.regularHours,
  };
  const dna = createSmartDefaultDNA(
    storedLocationToGoogle(stored, googleLocationIdOf(v)),
    null,
  );
  await db.insert(businessDna).values({
    locationId: loc.id,
    ...dna,
    contactEmail: null,
    isActive: true,
    version: 1,
  });
  await db.insert(suggestedPosts).values({
    locationId: loc.id,
    content: v.suggestion,
    topicType: "STANDARD",
    status: "pending",
    createdAt: new Date(now.getTime() - 3_600_000),
  });
  await db
    .insert(locationPerformanceCache)
    .values(performanceCacheRow(v, loc.id, now));
  const replied = list.filter((r) => r.isReplied).length;
  return `${v.name}: ${list.length} reviews (avg ${reviewTotals(list).averageRating}, ${list.length - replied} unreplied), ${v.posts.length} posts, ${photos.uploaded} photos, DNA ${dna.businessType}${photos.missing.length > 0 ? `; missing photos: ${photos.missing.join(", ")}` : ""}`;
}

async function main(): Promise<void> {
  if (process.env.DEMO_SEED_CONFIRM !== "yes") {
    throw new Error(
      "Refusing to run: set DEMO_SEED_CONFIRM=yes to write the demo account.",
    );
  }
  const email = (process.env.DEMO_EMAIL ?? "demo@nnh.ae").trim().toLowerCase();
  const supabase = adminClient();
  const now = new Date();
  const { id: profileId, created } = await ensureAuthUser(supabase, email);
  await assertDemoProfile(profileId, email, created);
  await removeOldDemo(supabase, profileId);
  await upsertProfile(profileId, email, now);
  const accountId = await insertDemoAccount(profileId, email, now);
  say(
    `Demo profile ${email} (${profileId}), Google account ${accountId} (is_demo)`,
  );
  for (const venue of DEMO_VENUES)
    say(`  ${await seedVenue(supabase, venue, accountId, now)}`);
  say(
    "Done. No password was set: send the owner a set-password link for this email.",
  );
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exit(1);
  });
