#!/usr/bin/env tsx
/**
 * Verify Supabase Keys
 *
 * This script verifies that all Supabase keys are valid and working
 */

import { config } from "dotenv";

// Load environment variables
config({ path: ".env.local" });

console.log("🔐 Verifying Supabase Configuration...\n");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Check if all keys are present
console.log("📋 Environment Variables:");
console.log(
  `   ✅ NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl ? "Set" : "❌ Missing"}`,
);
console.log(
  `   ${anonKey ? "✅" : "❌"} NEXT_PUBLIC_SUPABASE_ANON_KEY: ${anonKey ? anonKey.substring(0, 30) + "..." : "Missing"}`,
);
console.log(
  `   ${serviceRoleKey ? "✅" : "❌"} SUPABASE_SERVICE_ROLE_KEY: ${serviceRoleKey ? serviceRoleKey.substring(0, 30) + "..." : "Missing"}`,
);

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  console.error("\n❌ Missing required environment variables");
  process.exit(1);
}

interface JWTPayload {
  role?: string;
  iss?: string;
  iat?: number;
  exp?: number;
}

// Decode JWT to check role
function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64").toString(),
    ) as JWTPayload;
    return payload;
  } catch (error) {
    return null;
  }
}

console.log("\n🔍 Analyzing Keys:");

// Check Anon Key
const anonPayload = decodeJWT(anonKey);
if (anonPayload) {
  console.log("\n📱 Anon Key:");
  console.log(`   Role: ${anonPayload.role || "Unknown"}`);
  console.log(`   Issuer: ${anonPayload.iss || "Unknown"}`);
  console.log(
    `   Issued at: ${anonPayload.iat ? new Date(anonPayload.iat * 1000).toLocaleString() : "Unknown"}`,
  );
  console.log(
    `   Expires: ${anonPayload.exp ? new Date(anonPayload.exp * 1000).toLocaleString() : "Never"}`,
  );

  if (anonPayload.role !== "anon") {
    console.warn(`   ⚠️  Expected role 'anon' but got '${anonPayload.role}'`);
  }
} else {
  console.error("   ❌ Invalid JWT format for Anon Key");
}

// Check Service Role Key
const servicePayload = decodeJWT(serviceRoleKey);
if (servicePayload) {
  console.log("\n🔑 Service Role Key:");
  console.log(`   Role: ${servicePayload.role || "Unknown"}`);
  console.log(`   Issuer: ${servicePayload.iss || "Unknown"}`);
  console.log(
    `   Issued at: ${servicePayload.iat ? new Date(servicePayload.iat * 1000).toLocaleString() : "Unknown"}`,
  );
  console.log(
    `   Expires: ${servicePayload.exp ? new Date(servicePayload.exp * 1000).toLocaleString() : "Never"}`,
  );

  if (servicePayload.role !== "service_role") {
    console.error(
      `   ❌ Expected role 'service_role' but got '${servicePayload.role}'`,
    );
    console.error(
      `\n💡 PROBLEM FOUND: SUPABASE_SERVICE_ROLE_KEY is NOT a service_role key!`,
    );
    console.error(
      `   Please update your .env.local with the correct service_role key from:`,
    );
    console.error(
      `   ${supabaseUrl.replace("https://", "https://supabase.com/dashboard/project/").replace(".supabase.co", "")}/settings/api`,
    );
    process.exit(1);
  }

  // Check if expired
  if (servicePayload.exp) {
    const expiresAt = new Date(servicePayload.exp * 1000);
    const now = new Date();
    if (expiresAt < now) {
      console.error(
        `   ❌ Key is EXPIRED! Expired on ${expiresAt.toLocaleString()}`,
      );
      console.error(`\n💡 PROBLEM FOUND: Service Role Key is expired!`);
      console.error(
        `   Please generate a new service_role key from Supabase dashboard.`,
      );
      process.exit(1);
    }
  }
} else {
  console.error("   ❌ Invalid JWT format for Service Role Key");
  process.exit(1);
}

// Try to connect with service role
async function testConnection(): Promise<void> {
  console.log("\n🧪 Testing Service Role Connection...");
  try {
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(supabaseUrl!, serviceRoleKey!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data, error } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });

    if (error) {
      console.error(`   ❌ Failed: ${error.message}`);
      if (error.message.includes("signature")) {
        console.error(`\n💡 PROBLEM FOUND: Signature verification failed!`);
        console.error(
          `   This usually means the service_role key doesn't match your Supabase project.`,
        );
        console.error(`   Please verify your key at:`);
        console.error(
          `   ${supabaseUrl!.replace("https://", "https://supabase.com/dashboard/project/").replace(".supabase.co", "")}/settings/api`,
        );
      }
      process.exit(1);
    }

    console.log("   ✅ Successfully connected with service_role key");
    console.log(
      `   ✅ Can access admin functions (found ${data.users?.length || 0} user(s) in first page)`,
    );
  } catch (error) {
    console.error(
      `   ❌ Connection test failed:`,
      error instanceof Error ? error.message : error,
    );
    process.exit(1);
  }

  console.log("\n✨ All Supabase keys are valid and working!");
  console.log("\n💡 If you're still experiencing storage issues:");
  console.log(
    "   1. Verify the 'location-media' bucket exists in Supabase Dashboard",
  );
  console.log(
    "   2. Check bucket permissions (should be public or have proper RLS policies)",
  );
  console.log("   3. Run: pnpm setup:storage");
}

testConnection().catch((error) => {
  console.error("❌ Unexpected error:", error);
  process.exit(1);
});
