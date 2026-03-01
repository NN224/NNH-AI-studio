// app/api/webhooks/dataforseo/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { keywords, rankHistory, locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logError, logInfo, logWarn } from "@/lib/logger";

// Types for DataForSEO webhook payload
interface DataForSEOWebhookTask {
  id: string;
  status_code: number;
  status_message: string;
  time: string;
  cost: number;
  result_count: number;
  path: string[];
  data: {
    api: string;
    function: string;
    se: string;
    se_type: string;
    language_code: string;
    location_code: number;
    location_name: string;
    keyword: string;
    device: string;
    os: string;
  }[];
  result?: DataForSEOWebhookResult[];
}

interface DataForSEOWebhookResult {
  type: string;
  se_type: string;
  check_url: string;
  datetime: string;
  datetime_difference: number;
  items?: DataForSEOWebhookItem[];
}

interface DataForSEOWebhookItem {
  type: string;
  rank_group: number;
  rank_absolute: number;
  position: string;
  xpath: string;
  domain: string;
  title: string;
  url: string;
  breadcrumb?: string;
  website_name?: string;
  is_featured_snippet?: boolean;
  is_paid?: boolean;
  is_web_story?: boolean;
}

interface DataForSEOWebhookPayload {
  version: string;
  status_code: number;
  status_message: string;
  time: string;
  cost: number;
  tasks_count: number;
  tasks_error: number;
  tasks: DataForSEOWebhookTask[];
}

/**
 * POST handler for DataForSEO webhook callbacks
 * Processes async rank check results and updates the database
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const startTime = Date.now();

  logWarn("\n📥 [DataForSEO Webhook] Received", {
    timestamp: new Date().toISOString(),
  });

  try {
    // Parse the request body
    const payload = (await request.json()) as DataForSEOWebhookPayload;

    logWarn("📋 [DataForSEO Webhook] Payload", {
      status_code: payload.status_code,
      tasks_count: payload.tasks_count,
      tasks_error: payload.tasks_error,
    });

    // Validate payload structure
    if (
      payload.tasks === undefined ||
      payload.tasks === null ||
      payload.tasks.length === 0
    ) {
      logError("❌ [DataForSEO Webhook] No tasks in payload", { payload });
      return NextResponse.json(
        { error: "No tasks in payload" },
        { status: 400 },
      );
    }

    // Process each task (usually just one)
    for (const task of payload.tasks) {
      const taskId = task.id;

      if (!taskId) {
        logError("❌ [DataForSEO Webhook] Task missing ID", { task });
        continue;
      }

      logWarn("🔄 [DataForSEO Webhook] Processing task", {
        taskId,
        status_code: task.status_code,
        status_message: task.status_message,
      });

      // Find keyword by task_id
      const keyword = await db.query.keywords.findFirst({
        where: eq(keywords.lastTaskId, taskId),
      });

      if (!keyword) {
        logError("❌ [DataForSEO Webhook] Keyword not found for task", {
          taskId,
        });
        continue;
      }

      // Check if task failed
      if (task.status_code !== 20000) {
        logError("❌ [DataForSEO Webhook] Task failed", {
          taskId,
          keywordId: keyword.id,
          status_code: task.status_code,
          status_message: task.status_message,
        });

        // Update keyword status to failed
        await db
          .update(keywords)
          .set({
            taskStatus: "failed",
            updatedAt: new Date(),
          })
          .where(eq(keywords.id, keyword.id));

        continue;
      }

      // Get the result data
      const result = task.result?.[0];

      if (!result || !result.items || result.items.length === 0) {
        // No results - keyword not in top 100
        logWarn("⚠️ [DataForSEO Webhook] No results in top 100", {
          taskId,
          keywordId: keyword.id,
          keyword: keyword.term,
        });

        // Update keyword: no rank found, but task completed
        await db.transaction(async (tx) => {
          await tx
            .update(keywords)
            .set({
              previousRank: keyword.currentRank,
              currentRank: null,
              taskStatus: "completed",
              lastCheck: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(keywords.id, keyword.id));
        });

        continue;
      }

      // Get target domain from location's website URL
      const locationData = await db
        .select({
          websiteUrl: locations.websiteUrl,
        })
        .from(locations)
        .where(eq(locations.id, keyword.locationId))
        .limit(1);

      if ((locationData[0]?.websiteUrl ?? "").trim() === "") {
        logError("❌ [DataForSEO Webhook] Location has no website URL", {
          keywordId: keyword.id,
          locationId: keyword.locationId,
        });
        await db
          .update(keywords)
          .set({
            taskStatus: "failed",
            updatedAt: new Date(),
          })
          .where(eq(keywords.id, keyword.id));
        continue;
      }

      // Extract domain from website URL using helper function
      const targetDomain = extractDomain(locationData[0].websiteUrl);
      if ((targetDomain ?? "").trim() === "") {
        logError(
          "❌ [DataForSEO Webhook] Failed to extract domain from website URL",
          {
            keywordId: keyword.id,
            websiteUrl: locationData[0].websiteUrl,
          },
        );
        await db
          .update(keywords)
          .set({
            taskStatus: "failed",
            updatedAt: new Date(),
          })
          .where(eq(keywords.id, keyword.id));
        continue;
      }

      // Search for our domain in the results
      let myRank: number | null = null;
      const items = result.items ?? [];
      const domain = targetDomain as string;
      const targetDomainLower = domain.toLowerCase();

      const foundItem = items.find((item: DataForSEOWebhookItem) => {
        if (!item.domain) return false;
        const cleanItemDomain = item.domain.toLowerCase();
        return (
          cleanItemDomain.includes(targetDomainLower) ||
          targetDomainLower.includes(cleanItemDomain)
        );
      });

      if (foundItem && foundItem.rank_group) {
        myRank = foundItem.rank_group;
      }

      // Update database with results
      await db.transaction(async (tx) => {
        // Insert into rank_history only if we found a rank
        if (myRank !== null && myRank > 0) {
          await tx.insert(rankHistory).values({
            keywordId: keyword.id,
            rank: myRank,
            date: new Date(),
          });
        }

        // Update keyword with new rank and status
        await tx
          .update(keywords)
          .set({
            previousRank: keyword.currentRank,
            currentRank: myRank,
            taskStatus: "completed",
            lastCheck: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(keywords.id, keyword.id));
      });

      const duration = Date.now() - startTime;
      logInfo("✅ [DataForSEO Webhook] Processed successfully", {
        taskId,
        keywordId: keyword.id,
        keyword: keyword.term,
        rank: myRank,
        duration: `${duration}ms`,
      });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const duration = Date.now() - startTime;
    logError("❌ [DataForSEO Webhook] Failed", {
      duration: `${duration}ms`,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

// Allow GET for health checks / testing
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ status: "ok", service: "dataforseo-webhook" });
}

/**
 * Helper function to extract domain from website URL
 * Simple domain extractor that handles various URL formats
 */
function extractDomain(url: string | null | undefined): string | null {
  const urlStr = url ?? "";
  if (urlStr.trim() === "") return null;

  try {
    const urlObj = new URL(
      urlStr.startsWith("http") ? urlStr : `https://${urlStr}`,
    );
    return urlObj.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    // If URL parsing fails, try to clean it manually
    return urlStr
      .replace(/^(https?:\/\/)?(www\.)?/, "")
      .split("/")[0]
      .toLowerCase();
  }
}
