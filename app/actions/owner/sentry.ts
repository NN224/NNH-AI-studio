"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { isOwnerEmail } from "@/lib/config/owner";
import { logError } from '@/lib/logger/newrelic';

export interface SentryIssue {
  id: string;
  shortId: string;
  title: string;
  culprit: string;
  level: "error" | "warning" | "info" | "fatal";
  status: "resolved" | "unresolved" | "ignored";
  count: number;
  userCount: number;
  firstSeen: string;
  lastSeen: string;
  permalink: string;
  metadata: {
    type?: string;
    value?: string;
    filename?: string;
    function?: string;
  };
  project: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface SentryIssuesResult {
  status: "ok" | "error" | "warning";
  score: number;
  issues: SentryIssue[];
  summary: {
    total: number;
    errors: number;
    warnings: number;
    unresolved: number;
  };
  checkedAt: string;
  errorMessage?: string;
}

const getSentryIssuesSchema = z.object({
  query: z.string().optional(),
  limit: z.number().optional().default(25),
});

export const getSentryIssuesAction = createSafeAction(
  getSentryIssuesSchema,
  async (input, ctx): Promise<SentryIssuesResult> => {
    const { user } = ctx;

    // Owner-only check
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const authToken = process.env.SENTRY_AUTH_TOKEN;
    const org = process.env.SENTRY_ORG;
    const project = process.env.SENTRY_PROJECT;

    if (!authToken || !org || !project) {
      return {
        status: "error",
        score: 0,
        issues: [],
        summary: { total: 0, errors: 0, warnings: 0, unresolved: 0 },
        checkedAt: new Date().toISOString(),
        errorMessage: "Missing Sentry configuration (SENTRY_AUTH_TOKEN, SENTRY_ORG, or SENTRY_PROJECT)",
      };
    }

    try {
      // Sentry API - Get issues
      // Using de.sentry.io because DSN shows it's EU region
      const baseUrl = "https://de.sentry.io";
      const query = input.query || "is:unresolved";
      const limit = input.limit || 25;

      const response = await fetch(
        `${baseUrl}/api/0/projects/${org}/${project}/issues/?query=${encodeURIComponent(query)}&limit=${limit}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
          next: { revalidate: 60 }, // Cache for 1 minute
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        logError("Sentry API error", new Error(errorText), { status: response.status });
        
        // Check for specific error types
        if (response.status === 401 || response.status === 403) {
          return {
            status: "error",
            score: 0,
            issues: [],
            summary: { total: 0, errors: 0, warnings: 0, unresolved: 0 },
            checkedAt: new Date().toISOString(),
            errorMessage: "Sentry API authentication failed. Please check your SENTRY_AUTH_TOKEN has the correct permissions (project:read, event:read).",
          };
        }

        return {
          status: "error",
          score: 0,
          issues: [],
          summary: { total: 0, errors: 0, warnings: 0, unresolved: 0 },
          checkedAt: new Date().toISOString(),
          errorMessage: `Sentry API error: ${response.status} - ${errorText}`,
        };
      }

      const issues: SentryIssue[] = await response.json();

      // Calculate summary
      const summary = {
        total: issues.length,
        errors: issues.filter((i) => i.level === "error" || i.level === "fatal").length,
        warnings: issues.filter((i) => i.level === "warning").length,
        unresolved: issues.filter((i) => i.status === "unresolved").length,
      };

      // Calculate score (100 = no issues, -10 per unresolved error, -5 per warning)
      let score = 100;
      score -= summary.errors * 10;
      score -= summary.warnings * 5;
      score = Math.max(0, score);

      const status = summary.errors > 0 ? "error" : summary.warnings > 0 ? "warning" : "ok";

      return {
        status,
        score,
        issues,
        summary,
        checkedAt: new Date().toISOString(),
      };
    } catch (error) {
      logError("Failed to fetch Sentry issues:", error);
      return {
        status: "error",
        score: 0,
        issues: [],
        summary: { total: 0, errors: 0, warnings: 0, unresolved: 0 },
        checkedAt: new Date().toISOString(),
        errorMessage: error instanceof Error ? error.message : "Failed to connect to Sentry",
      };
    }
  }
);
