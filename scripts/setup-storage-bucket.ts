#!/usr/bin/env tsx
/**
 * Setup Supabase Storage Bucket for Media
 *
 * This script checks if the location-media bucket exists and creates it if needed.
 * Run with: pnpm tsx scripts/setup-storage-bucket.ts
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { logError } from '@/lib/logger/newrelic';

// Load environment variables
config({ path: ".env.local" });

const BUCKET_NAME = "location-media";
const MAX_FILE_SIZE_BYTES = 10485760; // 10MB

/**
 * Sets up the Supabase storage bucket for location media.
 * Creates the bucket if it doesn't exist, configures it with public access,
 * and validates setup with a test upload.
 * @throws {Error} If required environment variables are missing or bucket operations fail
 */
async function setupStorageBucket() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    logError("❌ Missing environment variables:");
    if (!supabaseUrl) logError("   - NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceRoleKey) logError("   - SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  console.log("🔧 Setting up Supabase Storage Bucket...\n");
  console.log(`📦 Bucket name: ${BUCKET_NAME}`);
  console.log(`🌐 Supabase URL: ${supabaseUrl}\n`);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Check if bucket exists
  console.log("🔍 Checking if bucket exists...");
  const { data: buckets, error: listError } =
    await supabase.storage.listBuckets();

  if (listError) {
    logError("❌ Error listing buckets:", listError.message);
    process.exit(1);
  }

  const bucketExists = buckets?.some((b) => b.name === BUCKET_NAME);

  if (bucketExists) {
    console.log(`✅ Bucket '${BUCKET_NAME}' already exists`);

    // Check bucket details
    const existingBucket = buckets?.find((b) => b.name === BUCKET_NAME);
    console.log(`   - Public: ${existingBucket?.public ? "Yes" : "No"}`);
    if (existingBucket?.created_at) {
      console.log(
        `   - Created: ${new Date(existingBucket.created_at).toLocaleDateString()}`,
      );
    }
  } else {
    console.log(`📦 Creating bucket '${BUCKET_NAME}'...`);

    const { data, error } = await supabase.storage.createBucket(BUCKET_NAME, {
      public: true, // Make bucket public for easy access
      fileSizeLimit: MAX_FILE_SIZE_BYTES,
      allowedMimeTypes: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
        "image/svg+xml",
      ],
    });

    if (error) {
      logError("❌ Error creating bucket:", error.message);
      process.exit(1);
    }

    console.log(`✅ Bucket '${BUCKET_NAME}' created successfully`);
  }

  // Test upload
  console.log("\n🧪 Testing upload...");
  // Create a simple 1x1 PNG image (valid image data)
  const testContent = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  const testPath = "test/test.png";

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(testPath, testContent, {
      contentType: "image/png",
      upsert: true,
    });

  if (uploadError) {
    logError("❌ Upload test failed:", uploadError.message);
    console.log("\n💡 Possible solutions:");
    console.log("   1. Check your SUPABASE_SERVICE_ROLE_KEY is correct");
    console.log(
      "   2. Verify the bucket has proper permissions in Supabase dashboard",
    );
    console.log("   3. Check RLS policies on the storage.buckets table");
    process.exit(1);
  }

  console.log("✅ Upload test successful");

  // Clean up test file
  const { error: removeError } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([testPath]);
  if (removeError) {
    console.warn("⚠️  Failed to remove test file:", removeError.message);
  } else {
    console.log("🧹 Test file removed");
  }

  console.log("\n✨ Storage bucket setup complete!");
  console.log(`\n📝 Bucket configuration:`);
  console.log(`   - Name: ${BUCKET_NAME}`);
  console.log(`   - Public: Yes`);
  console.log(`   - Max file size: 10MB`);
  console.log(`   - Allowed types: JPEG, PNG, GIF, WebP, SVG`);
}

setupStorageBucket().catch((error) => {
  logError("❌ Unexpected error:", error);
  process.exit(1);
});
