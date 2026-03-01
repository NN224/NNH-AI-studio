"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { isOwnerEmail } from "@/lib/config/owner";
import { logHealthCheck, createAlert } from "@/lib/db/admin-helpers";
import { z as _z } from "zod";
import {
  healthCheckSchema,
  type SystemHealthResponse,
  type HealthCheckResult,
} from "./types";
import { sql } from "drizzle-orm";

/**
 * Check system health
 */
export const checkSystemHealth = createSafeAction(
  healthCheckSchema,
  async (input, ctx) => {
    const { user } = ctx;
    const startTime = Date.now();

    const { logInfo, logWarn } = await import("@/lib/logger");
    logWarn("🏥 [Health Check] Starting", { userId: user.id });

    // Verify owner
    if (isOwnerEmail(user.email ?? "") === false) {
      throw new Error("Unauthorized: Owner access required");
    }

    const checks: HealthCheckResult[] = [];
    const checkTypes = input.checkTypes ?? [
      "database",
      "google_api",
      "ai",
      "inngest",
      "supabase",
      "stripe",
    ];

    // 1. Database Check
    if (checkTypes.includes("database")) {
      const dbCheck = await checkDatabase();
      checks.push(dbCheck);
      await logHealthCheck({
        checkType: "database",
        status: dbCheck.status,
        responseTime: dbCheck.responseTime,
        details: dbCheck.details,
      });
    }

    // 2. Google API Check
    if (checkTypes.includes("google_api")) {
      const googleCheck = await checkGoogleAPI();
      checks.push(googleCheck);
      await logHealthCheck({
        checkType: "google_api",
        status: googleCheck.status,
        responseTime: googleCheck.responseTime,
        details: googleCheck.details,
      });
    }

    // 3. AI Check
    if (checkTypes.includes("ai")) {
      const aiCheck = await checkAI();
      checks.push(aiCheck);
      await logHealthCheck({
        checkType: "ai",
        status: aiCheck.status,
        responseTime: aiCheck.responseTime,
        details: aiCheck.details,
      });
    }

    // 4. Inngest Check
    if (checkTypes.includes("inngest")) {
      const inngestCheck = await checkInngest();
      checks.push(inngestCheck);
      await logHealthCheck({
        checkType: "inngest",
        status: inngestCheck.status,
        details: inngestCheck.details,
      });
    }

    // Calculate overall health
    const criticalCount = checks.filter((c) => c.status === "critical").length;
    const warningCount = checks.filter((c) => c.status === "warning").length;

    let overall: "healthy" | "warning" | "critical";
    if (criticalCount > 0) {
      overall = "critical";
    } else if (warningCount > 0) {
      overall = "warning";
    } else {
      overall = "healthy";
    }

    const score = Math.round(
      (checks.filter((c) => c.status === "healthy").length / checks.length) *
        100,
    );

    // Create alert if critical
    if (overall === "critical") {
      await createAlert({
        severity: "critical",
        component: "system",
        message: `System health critical: ${criticalCount} component(s) failing`,
        details: { checks: checks.filter((c) => c.status === "critical") },
      });
    }

    const response: SystemHealthResponse = {
      overall,
      score,
      checks,
      timestamp: new Date(),
    };

    logInfo("✅ [Health Check] Complete", {
      duration: `${Date.now() - startTime}ms`,
      overall,
      score,
    });

    return response;
  },
);

/**
 * Individual health check functions
 */

async function checkDatabase(): Promise<HealthCheckResult> {
  const start = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    const responseTime = Date.now() - start;

    return {
      component: "Database",
      status: responseTime < 500 ? "healthy" : "warning",
      responseTime,
      message: responseTime < 500 ? "Database connection OK" : "Database slow",
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "Database",
      status: "critical",
      responseTime: Date.now() - start,
      message: "Database connection failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}

async function checkGoogleAPI(): Promise<HealthCheckResult> {
  const start = Date.now();
  try {
    // Simple check: verify we have accounts with valid tokens
    const { googleAccounts } = await import("@/lib/db/schema");
    const { count } = await import("drizzle-orm");

    const result = await db.select({ count: count() }).from(googleAccounts);

    const accountCount = result[0]?.count || 0;
    const responseTime = Date.now() - start;

    return {
      component: "Google API",
      status: accountCount > 0 ? "healthy" : "warning",
      responseTime,
      message: `${accountCount} Google accounts connected`,
      details: { accountCount },
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "Google API",
      status: "critical",
      message: "Google API check failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}

async function checkAI(): Promise<HealthCheckResult> {
  const start = Date.now();
  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ??
        process.env.GEMINI_API_KEY ??
        "",
    );
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    // Simple test prompt
    await model.generateContent("Say 'OK'");
    const responseTime = Date.now() - start;

    return {
      component: "AI (Gemini)",
      status: "healthy",
      responseTime,
      message: "AI API working",
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "AI (Gemini)",
      status: "critical",
      message: "AI API failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}

async function checkInngest(): Promise<HealthCheckResult> {
  try {
    // Check if Inngest is configured
    const inngestKey = process.env.INNGEST_EVENT_KEY;
    const inngestUrl = process.env.INNGEST_SIGNING_KEY;

    if ((inngestKey ?? "").trim() === "" || (inngestUrl ?? "").trim() === "") {
      return {
        component: "Inngest",
        status: "warning",
        message: "Inngest not configured",
        lastChecked: new Date(),
      };
    }

    return {
      component: "Inngest",
      status: "healthy",
      message: "Inngest configured",
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "Inngest",
      status: "critical",
      message: "Inngest check failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}
