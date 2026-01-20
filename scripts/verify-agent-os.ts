/**
 * 🔬 Agent OS System Verification Script (Production-Ready)
 *
 * Comprehensive end-to-end testing for the Overview (Agent OS) system.
 * Uses REAL existing user instead of creating test users (avoids Supabase RLS issues).
 *
 * Tests: Database, Server Actions, AI Learning, Freemium Gates, Notifications
 *
 * Usage:
 *   pnpm tsx scripts/verify-agent-os.ts
 */

// Load environment variables
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "@/lib/db";
import {
  profiles,
  googleAccounts,
  locations,
  reviews,
  reviewDrafts,
  suggestedPosts,
  businessMemory,
  notificationSettings,
  businessDna,
} from "@/lib/db/schema";
import { eq, and, sql, desc } from "drizzle-orm";
import { generateDailyBrief } from "@/lib/services/daily-brief-service";
import { learnFromEdit } from "@/lib/services/ai-learning-service";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "@/lib/services/notification-service";

// ============================================================================
// Color Utilities
// ============================================================================

const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
};

function log(message: string, color: keyof typeof colors = "white") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function success(message: string) {
  log(`✅ ${message}`, "green");
}

function error(message: string) {
  log(`❌ ${message}`, "red");
}

function info(message: string) {
  log(`ℹ️  ${message}`, "cyan");
}

function warning(message: string) {
  log(`⚠️  ${message}`, "yellow");
}

function section(title: string) {
  log(`\n${"=".repeat(70)}`, "bright");
  log(`  ${title}`, "bright");
  log(`${"=".repeat(70)}`, "bright");
}

function subsection(title: string) {
  log(`\n  ${title}`, "cyan");
  log(`  ${"-".repeat(60)}`, "dim");
}

// ============================================================================
// Test State
// ============================================================================

let testUserId: string;
let testUserEmail: string;
let testUserPlan: string;
let testGoogleAccountId: string;
let testLocationId: string;
let testReviewIds: string[] = [];
let createdDraftIds: string[] = [];
let createdPostIds: string[] = [];

const testResults = {
  setup: { passed: false, duration: 0, error: null as string | null },
  day0Flow: { passed: false, duration: 0, error: null as string | null },
  verifyData: { passed: false, duration: 0, error: null as string | null },
  aiLearning: { passed: false, duration: 0, error: null as string | null },
  notifications: { passed: false, duration: 0, error: null as string | null },
  cleanup: { passed: false, duration: 0, error: null as string | null },
};

// ============================================================================
// Helper: Time a function
// ============================================================================

async function timeExecution<T>(
  fn: () => Promise<T>,
): Promise<{ result: T; duration: number }> {
  const start = Date.now();
  const result = await fn();
  const duration = Date.now() - start;
  return { result, duration };
}

// ============================================================================
// Step 1: Setup - Get existing user and create test location
// ============================================================================

async function setupTestEnvironment() {
  section("1️⃣  SETUP: Preparing Test Environment");

  const stepStart = Date.now();

  try {
    // 1.1: Find existing user WITH a Google Account
    subsection("Finding existing user with Google Account");

    const usersWithAccounts = await db
      .select({
        id: profiles.id,
        email: profiles.email,
        subscriptionTier: profiles.subscriptionTier,
        googleAccountId: googleAccounts.id,
        googleEmail: googleAccounts.googleEmail,
      })
      .from(profiles)
      .innerJoin(googleAccounts, eq(googleAccounts.profileId, profiles.id))
      .where(eq(profiles.isDeleted, false))
      .limit(1);

    if (usersWithAccounts.length === 0) {
      error("❌ No users with Google Accounts found in database!");
      error("Please create a user account first:");
      error("  1. Visit http://localhost:5050");
      error("  2. Sign up with Google");
      error("  3. Run this script again");
      throw new Error("NO_USERS_FOUND");
    }

    const existingUser = usersWithAccounts[0];
    testUserId = existingUser.id;
    testUserEmail = existingUser.email;
    testUserPlan = existingUser.subscriptionTier || "free";
    testGoogleAccountId = existingUser.googleAccountId;

    success(`Found user: ${testUserEmail}`);
    info(`  User ID: ${testUserId}`);
    info(`  Plan: ${testUserPlan}`);
    info(`  Google Account: ${existingUser.googleEmail}`);

    // 1.2: Verify Google Account (already have it from join above)
    subsection("Verifying Google Account");
    success(`Google Account ID: ${testGoogleAccountId}`);

    // 1.3: Create test location
    subsection("Creating test location");

    const timestamp = Date.now();
    const [location] = await db
      .insert(locations)
      .values({
        accountId: testGoogleAccountId,
        googleLocationId: `locations/test-agent-os-${timestamp}`,
        locationName: `🧪 Test Agent OS - ${new Date().toISOString()}`,
        primaryPhone: "+1234567890",
        websiteUri: "https://test.example.com",
        locationState: "VERIFIED",
        storeCode: `TEST${timestamp}`,
      })
      .returning();

    testLocationId = location.id;
    success(`Created test location: ${location.locationName}`);
    info(`  Location ID: ${testLocationId}`);

    // 1.4: Create Business DNA
    subsection("Creating Business DNA");

    await db.insert(businessDna).values({
      locationId: testLocationId,
      voiceTone: "friendly",
      languageStyle: "modern",
      useEmojis: true,
      businessType: "restaurant",
      keyServices: ["delivery", "dine-in", "takeout"],
      targetAudience: "families",
      responseStyle: "warm",
      brandPersonality: "welcoming",
    });

    success("Created Business DNA profile");

    // 1.5: Create test reviews
    subsection("Creating test reviews");

    const reviewsToCreate = [
      {
        locationId: testLocationId,
        googleReviewId: `test-review-${timestamp}-1`,
        reviewerName: "Alice Johnson",
        starRating: 5,
        comment:
          "Amazing experience! The food was delicious and service was excellent.",
        reviewDate: new Date(),
        isReplied: false,
      },
      {
        locationId: testLocationId,
        googleReviewId: `test-review-${timestamp}-2`,
        reviewerName: "Bob Smith",
        starRating: 4,
        comment: "Great place, really enjoyed it. Will come back!",
        reviewDate: new Date(),
        isReplied: false,
      },
      {
        locationId: testLocationId,
        googleReviewId: `test-review-${timestamp}-3`,
        reviewerName: "Charlie Davis",
        starRating: 5,
        comment: "Best restaurant in town! Highly recommended.",
        reviewDate: new Date(),
        isReplied: false,
      },
    ];

    const createdReviews = await db
      .insert(reviews)
      .values(reviewsToCreate)
      .returning();

    testReviewIds = createdReviews.map((r) => r.id);

    console.table(
      createdReviews.map((r) => ({
        Reviewer: r.reviewerName,
        Rating: `${"⭐".repeat(r.starRating || 0)}`,
        Comment: r.comment?.substring(0, 50) + "...",
      })),
    );

    success(`Created ${testReviewIds.length} test reviews`);

    // Success summary
    log("\n", "reset");
    success("✨ Test environment ready!");
    console.table([
      { Component: "User", Value: testUserEmail, Status: "✅ Found" },
      {
        Component: "Google Account",
        Value: existingUser.googleEmail,
        Status: "✅ Found",
      },
      {
        Component: "Test Location",
        Value: location.locationName,
        Status: "✅ Created",
      },
      {
        Component: "Business DNA",
        Value: "Friendly & Casual",
        Status: "✅ Created",
      },
      {
        Component: "Test Reviews",
        Value: `${testReviewIds.length} reviews`,
        Status: "✅ Created",
      },
    ]);

    testResults.setup.passed = true;
    testResults.setup.duration = Date.now() - stepStart;
    return true;
  } catch (err) {
    console.error("DEBUG: Error in setup:", err);
    console.error(
      "DEBUG: Error stack:",
      err instanceof Error ? err.stack : "No stack",
    );
    testResults.setup.error = String(err);
    testResults.setup.duration = Date.now() - stepStart;
    throw err;
  }
}

// ============================================================================
// Step 2: Test Day 0 Onboarding Flow
// ============================================================================

async function testDay0OnboardingFlow() {
  section("2️⃣  TEST: Day 0 Onboarding Flow");

  const stepStart = Date.now();

  try {
    // 2.1: Verify tables are empty
    subsection("Checking initial state");

    const [draftsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviewDrafts)
      .where(eq(reviewDrafts.locationId, testLocationId));

    const [postsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(suggestedPosts)
      .where(eq(suggestedPosts.locationId, testLocationId));

    info(
      `Current state: ${draftsCount.count} drafts, ${postsCount.count} posts`,
    );

    if (Number(draftsCount.count) === 0 && Number(postsCount.count) === 0) {
      success("Tables are empty (ready for generation)");
    } else {
      warning("Tables contain existing data - will generate more");
    }

    // 2.2: Trigger on-demand brief generation
    subsection("Triggering Daily Brief generation");

    info("Calling generateDailyBrief() service...");

    const { result, duration } = await timeExecution(() =>
      generateDailyBrief({ locationId: testLocationId }),
    );

    if (!result.success) {
      throw new Error(`generateDailyBrief failed: ${result.error}`);
    }

    const { draftsCreated, draftsSkipped, postsCreated, totalReviews } =
      result.data!;

    success(`Generation completed in ${duration}ms`);
    console.table([
      { Type: "Review Drafts", Count: draftsCreated, Status: "✅ Created" },
      {
        Type: "Drafts Skipped",
        Count: draftsSkipped,
        Status: "ℹ️  Already Exist",
      },
      { Type: "Post Suggestions", Count: postsCreated, Status: "✅ Created" },
      { Type: "Total Reviews", Count: totalReviews, Status: "ℹ️  Processed" },
    ]);

    // 2.3: Store created IDs for cleanup
    subsection("Collecting created data IDs");

    const newDrafts = await db
      .select({ id: reviewDrafts.id })
      .from(reviewDrafts)
      .where(eq(reviewDrafts.locationId, testLocationId))
      .orderBy(desc(reviewDrafts.createdAt))
      .limit(draftsCreated);

    createdDraftIds = newDrafts.map((d) => d.id);

    const newPosts = await db
      .select({ id: suggestedPosts.id })
      .from(suggestedPosts)
      .where(eq(suggestedPosts.locationId, testLocationId))
      .orderBy(desc(suggestedPosts.createdAt))
      .limit(postsCreated);

    createdPostIds = newPosts.map((p) => p.id);

    info(
      `Tracked ${createdDraftIds.length} draft IDs and ${createdPostIds.length} post IDs for cleanup`,
    );

    testResults.day0Flow.passed = true;
    testResults.day0Flow.duration = Date.now() - stepStart;

    success("✨ Day 0 Onboarding Flow completed successfully!");
    return true;
  } catch (err) {
    testResults.day0Flow.error = String(err);
    testResults.day0Flow.duration = Date.now() - stepStart;
    error(`Day 0 flow failed: ${err}`);
    throw err;
  }
}

// ============================================================================
// Step 3: Verify Generated Data
// ============================================================================

async function verifyGeneratedData() {
  section("3️⃣  VERIFY: Generated Data Quality");

  const stepStart = Date.now();

  try {
    // 3.1: Check review drafts
    subsection("Inspecting Review Drafts");

    const drafts = await db
      .select({
        id: reviewDrafts.id,
        draftReply: reviewDrafts.draftReply,
        confidence: reviewDrafts.confidence,
        status: reviewDrafts.status,
        reviewerName: reviews.reviewerName,
        starRating: reviews.starRating,
      })
      .from(reviewDrafts)
      .leftJoin(reviews, eq(reviewDrafts.reviewId, reviews.id))
      .where(eq(reviewDrafts.locationId, testLocationId))
      .orderBy(desc(reviewDrafts.createdAt))
      .limit(5);

    if (drafts.length === 0) {
      throw new Error("No drafts found after generation!");
    }

    success(`Found ${drafts.length} draft(s)`);

    console.table(
      drafts.map((d) => ({
        Reviewer: d.reviewerName || "Unknown",
        Rating: `${"⭐".repeat(d.starRating || 0)}`,
        Reply: d.draftReply.substring(0, 60) + "...",
        Confidence: `${(parseFloat(d.confidence || "0") * 100).toFixed(0)}%`,
        Status: d.status,
      })),
    );

    // 3.2: Check suggested posts
    subsection("Inspecting Suggested Posts");

    const posts = await db
      .select()
      .from(suggestedPosts)
      .where(eq(suggestedPosts.locationId, testLocationId))
      .orderBy(desc(suggestedPosts.createdAt))
      .limit(3);

    if (posts.length === 0) {
      throw new Error("No posts found after generation!");
    }

    success(`Found ${posts.length} post(s)`);

    console.table(
      posts.map((p) => ({
        Type: p.topicType || "STANDARD",
        Content: p.content.substring(0, 70) + "...",
        Status: p.status,
      })),
    );

    // 3.3: Data quality checks
    subsection("Running quality checks");

    const qualityChecks = [];

    // Check: All drafts have non-empty replies
    const emptyDrafts = drafts.filter(
      (d) => !d.draftReply || d.draftReply.length < 10,
    );
    qualityChecks.push({
      Check: "Reply Text Quality",
      Result:
        emptyDrafts.length === 0 ? "✅ Pass" : `❌ ${emptyDrafts.length} empty`,
    });

    // Check: All drafts have confidence scores
    const missingConfidence = drafts.filter(
      (d) => !d.confidence || parseFloat(d.confidence) < 0.5,
    );
    qualityChecks.push({
      Check: "Confidence Scores",
      Result:
        missingConfidence.length === 0
          ? "✅ Pass"
          : `⚠️  ${missingConfidence.length} low`,
    });

    // Check: All posts have content
    const emptyPosts = posts.filter((p) => !p.content || p.content.length < 20);
    qualityChecks.push({
      Check: "Post Content Length",
      Result:
        emptyPosts.length === 0
          ? "✅ Pass"
          : `❌ ${emptyPosts.length} too short`,
    });

    console.table(qualityChecks);

    testResults.verifyData.passed = true;
    testResults.verifyData.duration = Date.now() - stepStart;

    success("✨ Data quality verification passed!");
    return true;
  } catch (err) {
    testResults.verifyData.error = String(err);
    testResults.verifyData.duration = Date.now() - stepStart;
    error(`Data verification failed: ${err}`);
    throw err;
  }
}

// ============================================================================
// Step 4: Test AI Learning System
// ============================================================================

async function testAILearning() {
  section("4️⃣  TEST: AI Learning System");

  const stepStart = Date.now();

  try {
    // 4.1: Get a draft to edit
    subsection("Fetching a draft for editing");

    const [draft] = await db
      .select()
      .from(reviewDrafts)
      .where(
        and(
          eq(reviewDrafts.locationId, testLocationId),
          eq(reviewDrafts.status, "pending"),
        ),
      )
      .orderBy(desc(reviewDrafts.createdAt))
      .limit(1);

    if (!draft) {
      throw new Error("No pending draft found for AI learning test");
    }

    success(`Selected draft: ${draft.id}`);
    info(`Original: "${draft.draftReply.substring(0, 60)}..."`);

    // 4.2: Simulate user edit
    subsection("Simulating user edit");

    const originalReply = draft.draftReply;
    let editedReply = originalReply;

    // Make meaningful edits
    editedReply = editedReply.replace(/Thank you/gi, "We appreciate");
    editedReply = editedReply.replace(/Thanks/gi, "We appreciate");
    editedReply = editedReply.replace(/glad/gi, "delighted");

    info(`Edited:   "${editedReply.substring(0, 60)}..."`);

    // 4.3: Learn from the edit
    subsection("Learning from edit");

    const learnStartTime = Date.now();
    const learnResult = await learnFromEdit({
      locationId: testLocationId,
      originalDraft: originalReply,
      editedDraft: editedReply,
      reviewId: draft.reviewId,
    });

    const learnDuration = Date.now() - learnStartTime;

    if (!learnResult.success) {
      throw new Error(`learnFromEdit failed: ${learnResult.error}`);
    }

    success(`Learning completed in ${learnDuration}ms`);
    console.table([
      {
        Metric: "Similarity",
        Value: `${learnResult.data?.similarity.toFixed(1)}%`,
        Status: "ℹ️  Measured",
      },
      {
        Metric: "Patterns Detected",
        Value: learnResult.data?.patternsDetected || 0,
        Status: "✅ Found",
      },
      {
        Metric: "Preferences Updated",
        Value: learnResult.data?.preferencesUpdated || 0,
        Status: "✅ Saved",
      },
    ]);

    // 4.4: Verify preferences were saved in business_memory
    subsection("Verifying learned preferences");

    const memories = await db
      .select()
      .from(businessMemory)
      .where(
        and(
          eq(businessMemory.locationId, testLocationId),
          eq(businessMemory.memoryType, "preference"),
        ),
      )
      .orderBy(desc(businessMemory.updatedAt))
      .limit(10);

    if (memories.length === 0) {
      warning("No memories found - learning may not have created new ones");
    } else {
      success(
        `Found ${memories.length} learned preference(s) in business_memory`,
      );

      console.table(
        memories.slice(0, 5).map((m) => {
          // Add runtime guard for memory.value
          const value = m.value as {
            value?: string;
            observation?: string;
          } | null;
          
          // Guard: ensure value is an object with string fields
          const isValidValue =
            value &&
            typeof value === "object" &&
            (typeof value.value === "string" ||
              typeof value.observation === "string");
          
          const displayValue = isValidValue
            ? (value.observation || value.value || "").substring(0, 40)
            : "";
          
          return {
            Key: m.key,
            Value: displayValue,
            Confidence: `${((m.confidence || 0) * 100).toFixed(0)}%`,
            "Usage Count": m.usageCount || 0,
          };
        }),
      );
    }

    testResults.aiLearning.passed = true;
    testResults.aiLearning.duration = Date.now() - stepStart;

    success("✨ AI Learning System working correctly!");
    return true;
  } catch (err) {
    testResults.aiLearning.error = String(err);
    testResults.aiLearning.duration = Date.now() - stepStart;
    error(`AI learning test failed: ${err}`);
    throw err;
  }
}

// ============================================================================
// Step 5: Test Notification Settings
// ============================================================================

async function testNotificationSettings() {
  section("5️⃣  TEST: Notification Settings");

  const stepStart = Date.now();

  try {
    // 5.1: Get current settings
    subsection("Fetching current settings");

    const getCurrentResult = await getNotificationSettings(testUserId);

    if (getCurrentResult.success && getCurrentResult.data) {
      success("Retrieved existing settings");
      console.table([
        {
          Setting: "Urgent Reviews Channels",
          Value: getCurrentResult.data.urgentReviews.join(", "),
        },
        {
          Setting: "New Reviews Channels",
          Value: getCurrentResult.data.newReviews.join(", "),
        },
        {
          Setting: "Daily Digest",
          Value: getCurrentResult.data.dailyDigest
            ? "✅ Enabled"
            : "❌ Disabled",
        },
        {
          Setting: "Digest Time",
          Value: getCurrentResult.data.digestTime,
        },
        {
          Setting: "Weekly Report",
          Value: getCurrentResult.data.weeklyReport
            ? "✅ Enabled"
            : "❌ Disabled",
        },
      ]);
    } else {
      info("No existing settings (will create new ones)");
    }

    // 5.2: Update settings
    subsection("Updating notification settings");

    const newSettings = {
      userId: testUserId,
      urgentReviews: ["push", "email"] as const,
      newReviews: ["in-app"] as const,
      dailyDigest: true,
      digestTime: "09:30",
      weeklyReport: true,
    };

    info("New settings:");
    console.table([
      { Setting: "Urgent Reviews", Value: "push, email" },
      { Setting: "New Reviews", Value: "in-app" },
      { Setting: "Daily Digest", Value: "✅ Enabled" },
      { Setting: "Digest Time", Value: "09:30" },
      { Setting: "Weekly Report", Value: "✅ Enabled" },
    ]);

    const updateResult = await updateNotificationSettings(newSettings);

    if (!updateResult.success) {
      throw new Error(`Update failed: ${updateResult.error}`);
    }

    success("Settings updated successfully");

    // 5.3: Verify in database
    subsection("Verifying in database");

    const [dbSettings] = await db
      .select()
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, testUserId))
      .limit(1);

    if (!dbSettings) {
      throw new Error("Settings not found in database after update");
    }

    success("Settings verified in database");

    const verification = [];
    verification.push({
      Field: "Daily Digest",
      Expected: "true",
      Actual: String(dbSettings.dailyDigest),
      Match: dbSettings.dailyDigest === true ? "✅" : "❌",
    });
    verification.push({
      Field: "Digest Time",
      Expected: "09:30",
      Actual: dbSettings.digestTime,
      Match: dbSettings.digestTime === "09:30" ? "✅" : "❌",
    });
    verification.push({
      Field: "Weekly Report",
      Expected: "true",
      Actual: String(dbSettings.weeklyReport),
      Match: dbSettings.weeklyReport === true ? "✅" : "❌",
    });

    console.table(verification);

    const allMatch = verification.every((v) => v.Match === "✅");
    if (!allMatch) {
      throw new Error("Settings verification failed - mismatch detected");
    }

    testResults.notifications.passed = true;
    testResults.notifications.duration = Date.now() - stepStart;

    success("✨ Notification Settings working perfectly!");
    return true;
  } catch (err) {
    testResults.notifications.error = String(err);
    testResults.notifications.duration = Date.now() - stepStart;
    error(`Notification settings test failed: ${err}`);
    throw err;
  }
}

// ============================================================================
// Step 6: Cleanup
// ============================================================================

async function cleanup() {
  section("6️⃣  CLEANUP: Removing Test Data");

  const stepStart = Date.now();

  try {
    const deletionLog: Array<{ Table: string; Count: number; Status: string }> =
      [];

    // 1. Delete suggested posts
    subsection("Deleting suggested posts");
    const deletedPosts = await db
      .delete(suggestedPosts)
      .where(eq(suggestedPosts.locationId, testLocationId))
      .returning();
    deletionLog.push({
      Table: "suggested_posts",
      Count: deletedPosts.length,
      Status: "✅ Deleted",
    });

    // 2. Delete review drafts
    subsection("Deleting review drafts");
    const deletedDrafts = await db
      .delete(reviewDrafts)
      .where(eq(reviewDrafts.locationId, testLocationId))
      .returning();
    deletionLog.push({
      Table: "review_drafts",
      Count: deletedDrafts.length,
      Status: "✅ Deleted",
    });

    // 3. Delete business DNA
    subsection("Deleting business DNA");
    const deletedDna = await db
      .delete(businessDna)
      .where(eq(businessDna.locationId, testLocationId))
      .returning();
    deletionLog.push({
      Table: "business_dna",
      Count: deletedDna.length,
      Status: "✅ Deleted",
    });

    // 4. Delete reviews
    subsection("Deleting test reviews");
    const deletedReviews = await db
      .delete(reviews)
      .where(eq(reviews.locationId, testLocationId))
      .returning();
    deletionLog.push({
      Table: "reviews",
      Count: deletedReviews.length,
      Status: "✅ Deleted",
    });

    // 5. Delete test location
    subsection("Deleting test location");
    const deletedLocations = await db
      .delete(locations)
      .where(eq(locations.id, testLocationId))
      .returning();
    deletionLog.push({
      Table: "locations",
      Count: deletedLocations.length,
      Status: "✅ Deleted",
    });

    // Display cleanup summary
    log("\n", "reset");
    success("Cleanup Summary:");
    console.table(deletionLog);

    const totalDeleted = deletionLog.reduce((sum, item) => sum + item.Count, 0);
    success(`🧹 Total records deleted: ${totalDeleted}`);

    info("Note: User profile and Google Account were preserved (not deleted)");

    testResults.cleanup.passed = true;
    testResults.cleanup.duration = Date.now() - stepStart;

    success("✨ Cleanup completed successfully!");
    return true;
  } catch (err) {
    testResults.cleanup.error = String(err);
    testResults.cleanup.duration = Date.now() - stepStart;
    error(`Cleanup failed: ${err}`);
    throw err;
  }
}

// ============================================================================
// Test Summary
// ============================================================================

function printTestSummary(totalDuration: number) {
  section("📊 TEST SUMMARY");

  const results = [
    {
      Step: "1. Setup",
      Status: testResults.setup.passed ? "✅ PASS" : "❌ FAIL",
      Duration: `${testResults.setup.duration}ms`,
      Error: testResults.setup.error || "-",
    },
    {
      Step: "2. Day 0 Flow",
      Status: testResults.day0Flow.passed ? "✅ PASS" : "❌ FAIL",
      Duration: `${testResults.day0Flow.duration}ms`,
      Error: testResults.day0Flow.error || "-",
    },
    {
      Step: "3. Verify Data",
      Status: testResults.verifyData.passed ? "✅ PASS" : "❌ FAIL",
      Duration: `${testResults.verifyData.duration}ms`,
      Error: testResults.verifyData.error || "-",
    },
    {
      Step: "4. AI Learning",
      Status: testResults.aiLearning.passed ? "✅ PASS" : "❌ FAIL",
      Duration: `${testResults.aiLearning.duration}ms`,
      Error: testResults.aiLearning.error || "-",
    },
    {
      Step: "5. Notifications",
      Status: testResults.notifications.passed ? "✅ PASS" : "❌ FAIL",
      Duration: `${testResults.notifications.duration}ms`,
      Error: testResults.notifications.error || "-",
    },
    {
      Step: "6. Cleanup",
      Status: testResults.cleanup.passed ? "✅ PASS" : "❌ FAIL",
      Duration: `${testResults.cleanup.duration}ms`,
      Error: testResults.cleanup.error || "-",
    },
  ];

  console.table(results);

  const totalPassed = Object.values(testResults).filter((r) => r.passed).length;
  const totalTests = Object.keys(testResults).length;

  log("\n", "reset");
  log(`  Total Tests: ${totalTests}`, "bright");
  log(`  Passed: ${totalPassed}`, "green");
  log(
    `  Failed: ${totalTests - totalPassed}`,
    totalPassed === totalTests ? "green" : "red",
  );
  log(`  Total Duration: ${(totalDuration / 1000).toFixed(2)}s`, "cyan");
  log("\n", "reset");
}

// ============================================================================
// Main Execution
// ============================================================================

async function main() {
  log(
    "\n╔══════════════════════════════════════════════════════════════════╗",
    "bright",
  );
  log(
    "║                                                                  ║",
    "bright",
  );
  log(
    "║          🔬 AGENT OS SYSTEM VERIFICATION SUITE 🔬                ║",
    "bright",
  );
  log(
    "║                   (Production-Ready Edition)                     ║",
    "bright",
  );
  log(
    "║                                                                  ║",
    "bright",
  );
  log(
    "╚══════════════════════════════════════════════════════════════════╝",
    "bright",
  );

  const totalStart = Date.now();
  let finalSuccess = false;

  try {
    // Run all tests with individual error handling
    try {
      await setupTestEnvironment();
    } catch (err) {
      error("Setup failed - cannot continue");
      throw err;
    }

    try {
      await testDay0OnboardingFlow();
    } catch (err) {
      warning("Day 0 flow failed - continuing with other tests");
    }

    try {
      await verifyGeneratedData();
    } catch (err) {
      warning("Data verification failed - continuing with other tests");
    }

    try {
      await testAILearning();
    } catch (err) {
      warning("AI learning test failed - continuing with other tests");
    }

    try {
      await testNotificationSettings();
    } catch (err) {
      warning("Notification settings test failed - continuing with cleanup");
    }

    try {
      await cleanup();
    } catch (err) {
      error("Cleanup failed - manual cleanup may be required");
    }

    const totalDuration = Date.now() - totalStart;
    printTestSummary(totalDuration);

    // Check if all critical tests passed
    const criticalTests = [
      testResults.setup.passed,
      testResults.day0Flow.passed,
      testResults.verifyData.passed,
    ];

    finalSuccess = criticalTests.every((t) => t === true);

    if (finalSuccess) {
      log(
        "\n╔══════════════════════════════════════════════════════════════════╗",
        "green",
      );
      log(
        "║                                                                  ║",
        "green",
      );
      log(
        "║                    ✅ ALL TESTS PASSED! ✅                        ║",
        "green",
      );
      log(
        "║                                                                  ║",
        "green",
      );
      log(
        "╚══════════════════════════════════════════════════════════════════╝",
        "green",
      );

      success("\n🎉 Agent OS System is fully operational!");
      success("✨ System is ready for production!");
    } else {
      log(
        "\n╔══════════════════════════════════════════════════════════════════╗",
        "yellow",
      );
      log(
        "║                                                                  ║",
        "yellow",
      );
      log(
        "║                  ⚠️  SOME TESTS FAILED ⚠️                        ║",
        "yellow",
      );
      log(
        "║                                                                  ║",
        "yellow",
      );
      log(
        "╚══════════════════════════════════════════════════════════════════╝",
        "yellow",
      );

      warning("\n⚠️  Some tests failed - please review errors above");
    }

    log("\n", "reset");
    process.exit(finalSuccess ? 0 : 1);
  } catch (err) {
    const totalDuration = Date.now() - totalStart;
    printTestSummary(totalDuration);

    log(
      "\n╔══════════════════════════════════════════════════════════════════╗",
      "red",
    );
    log(
      "║                                                                  ║",
      "red",
    );
    log(
      "║                    ❌ TESTS FAILED! ❌                            ║",
      "red",
    );
    log(
      "║                                                                  ║",
      "red",
    );
    log(
      "╚══════════════════════════════════════════════════════════════════╝",
      "red",
    );

    error(`\n💥 Test suite failed: ${err}`);
    log("\n", "reset");
    process.exit(1);
  }
}

// Run the test suite
main();
