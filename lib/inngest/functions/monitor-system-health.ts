import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { systemHealthLogs } from "@/lib/db/schema";
import { logHealthCheck, createAlert } from "@/lib/db/admin-helpers";
import { sql } from "drizzle-orm";

/**
 * Monitor System Health - runs every minute
 * Checks: Database, Google API, AI, Inngest
 * Auto-creates alerts for critical issues
 */
export const monitorSystemHealth = inngest.createFunction(
  {
    id: "monitor-system-health",
    name: "Monitor System Health",
  },
  { cron: "* * * * *" }, // Every minute
  async ({ step }) => {
    console.log("\n🏥 [Health Monitor] Starting...");

    // Step 1: Check Database
    const dbHealth = await step.run("check-database", async () => {
      const start = Date.now();
      try {
        await db.execute(sql`SELECT 1`);
        const responseTime = Date.now() - start;

        await logHealthCheck({
          checkType: "database",
          status: responseTime < 500 ? "healthy" : "warning",
          responseTime,
        });

        return {
          status: responseTime < 500 ? "healthy" : "warning",
          responseTime,
        };
      } catch (error) {
        await logHealthCheck({
          checkType: "database",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 2: Check Google API
    const googleHealth = await step.run("check-google-api", async () => {
      try {
        const { googleAccounts } = await import("@/lib/db/schema");
        const { count } = await import("drizzle-orm");

        const result = await db.select({ count: count() }).from(googleAccounts);
        const accountCount = result[0]?.count || 0;

        const status = accountCount > 0 ? "healthy" : "warning";

        await logHealthCheck({
          checkType: "google_api",
          status,
          details: { accountCount },
        });

        return { status, accountCount };
      } catch (error) {
        await logHealthCheck({
          checkType: "google_api",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 3: Check AI
    const aiHealth = await step.run("check-ai", async () => {
      const start = Date.now();
      try {
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({
          model: "gemini-2.0-flash-exp",
        });

        await model.generateContent("test");
        const responseTime = Date.now() - start;

        await logHealthCheck({
          checkType: "ai",
          status: "healthy",
          responseTime,
        });

        return { status: "healthy", responseTime };
      } catch (error) {
        await logHealthCheck({
          checkType: "ai",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 4: Check Inngest
    const inngestHealth = await step.run("check-inngest", async () => {
      try {
        // Simple check: verify Inngest client is configured
        const configured =
          !!process.env.INNGEST_EVENT_KEY && !!process.env.INNGEST_SIGNING_KEY;

        const status = configured ? "healthy" : "warning";

        await logHealthCheck({
          checkType: "inngest",
          status,
          details: { configured },
        });

        return { status, configured };
      } catch (error) {
        await logHealthCheck({
          checkType: "inngest",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 5: Create alerts for critical issues
    await step.run("create-alerts", async () => {
      const criticalComponents: string[] = [];

      if (dbHealth.status === "critical") {
        criticalComponents.push("Database");
      }
      if (googleHealth.status === "critical") {
        criticalComponents.push("Google API");
      }
      if (aiHealth.status === "critical") {
        criticalComponents.push("AI");
      }
      if (inngestHealth.status === "critical") {
        criticalComponents.push("Inngest");
      }

      if (criticalComponents.length > 0) {
        await createAlert({
          severity: "critical",
          component: "system",
          message: `Critical failure detected: ${criticalComponents.join(", ")}`,
          details: { dbHealth, googleHealth, aiHealth, inngestHealth },
        });

        console.log("🚨 [Health Monitor] Critical alert created");
      }
    });

    console.log("✅ [Health Monitor] Complete");

    // Step 6: Trigger email alert if critical
    await step.run("trigger-email-alert", async () => {
      if (
        dbHealth.status === "critical" ||
        googleHealth.status === "critical" ||
        aiHealth.status === "critical" ||
        inngestHealth.status === "critical"
      ) {
        await inngest.send({
          name: "admin/alert.critical" as any,
          data: {
            component: "System" as any,
            message: "Critical component failure detected" as any,
            details: { dbHealth, googleHealth, aiHealth, inngestHealth } as any,
          } as any,
        });
      }
    });

    return {
      timestamp: new Date(),
      checks: {
        database: dbHealth.status,
        google_api: googleHealth.status,
        ai: aiHealth.status,
        inngest: inngestHealth.status,
      },
    };
  },
);
