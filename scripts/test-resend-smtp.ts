#!/usr/bin/env tsx
/**
 * Test Resend SMTP Connection
 * Run: npx tsx scripts/test-resend-smtp.ts
 */

import { Resend } from "resend";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const RESEND_API_KEY = process.env.RESEND_API_KEY;

async function testResend() {
  console.log("🔍 Testing Resend Configuration...\n");

  if (!RESEND_API_KEY) {
    console.error("❌ RESEND_API_KEY not found in .env.local");
    process.exit(1);
  }

  console.log("✅ API Key found:", RESEND_API_KEY.substring(0, 10) + "...");

  const resend = new Resend(RESEND_API_KEY);

  try {
    console.log("\n📧 Sending test email...");

    const { data, error } = await resend.emails.send({
      from: "NNH AI Studio <noreply@nnh.ae>",
      to: "test@example.com", // سيتم رفضه لأن example.com ليس domain حقيقي
      subject: "Test Email from NNH AI Studio",
      html: "<h1>Test Email</h1><p>If you receive this, Resend is working!</p>",
    });

    if (error) {
      console.error("\n❌ Error:", error);

      // Check common errors
      if (error.message?.includes("Domain")) {
        console.log(
          "\n💡 Tip: Make sure 'nnh.ae' domain is verified in Resend:",
        );
        console.log("   https://resend.com/domains");
      }

      if (error.message?.includes("Invalid")) {
        console.log("\n💡 Tip: Check your API key is correct");
      }
    } else {
      console.log("\n✅ Email sent successfully!");
      console.log("📬 Email ID:", data?.id);
    }
  } catch (err) {
    console.error("\n❌ Exception:", err);
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("📋 Next Steps:");
  console.log("1. Verify domain at: https://resend.com/domains");
  console.log("2. Configure Supabase SMTP with the settings above");
  console.log("3. Test signup with a real email address");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

testResend().catch(console.error);
