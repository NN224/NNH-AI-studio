/**
 * NNH AI Studio - Action Executor
 *
 * Executes approved agent actions:
 * - Reply to reviews
 * - Create posts
 * - Create internal tickets
 * - Send alerts/notifications
 */

import { db } from "@/lib/db";
import {
  reviews,
  locations,
  googleAccounts,
  internalTickets,
  type AgentAction,
  type NewInternalTicket,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { markActionExecuted, type ActionType } from "./index";
import { getValidAccessToken, createMyBusinessClient } from "@/lib/google/api-client";
import { inngest } from "@/lib/inngest/client";
import { logError } from '@/lib/logger/newrelic';

interface ExecutionResult {
  success: boolean;
  message: string;
  data?: Record<string, unknown>;
}

/**
 * Get access token for a location
 */
async function getAccessTokenForLocation(locationId: string): Promise<string | null> {
  // Get location and its account
  const [result] = await db
    .select({
      account: googleAccounts,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(eq(locations.id, locationId))
    .limit(1);

  if (!result?.account) {
    return null;
  }

  return getValidAccessToken({
    id: result.account.id,
    accessToken: result.account.accessToken,
    refreshToken: result.account.refreshToken,
    tokenExpiresAt: result.account.tokenExpiresAt,
  });
}

/**
 * Execute a review reply action
 */
async function executeReplyToReview(action: AgentAction): Promise<ExecutionResult> {
  const data = action.actionData as {
    reviewId: string;
    suggestedReply: string;
  };

  try {
    // Get review details
    const [review] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, data.reviewId));

    if (!review) {
      return { success: false, message: "Review not found" };
    }

    if (review.isReplied) {
      return { success: false, message: "Review already has a reply" };
    }

    // Get access token for the location's account
    const accessToken = await getAccessTokenForLocation(review.locationId);

    if (!accessToken) {
      return { success: false, message: "Could not get Google access token" };
    }

    // Use the MyBusiness client to post reply
    const mybusiness = createMyBusinessClient(accessToken);
    try {
      await mybusiness.accounts.locations.reviews.updateReply({
        name: review.googleReviewId,
        requestBody: { comment: data.suggestedReply },
      });
    } catch (apiError) {
      return { success: false, message: `Google API error: ${apiError instanceof Error ? apiError.message : "Unknown error"}` };
    }

    // Update review as replied
    await db
      .update(reviews)
      .set({
        isReplied: true,
        reply: data.suggestedReply,
      })
      .where(eq(reviews.id, data.reviewId));

    return {
      success: true,
      message: "Reply posted successfully",
      data: { reviewId: data.reviewId },
    };
  } catch (error) {
    logError("[ActionExecutor] Error replying to review:", error);
    return { success: false, message: `Error: ${error instanceof Error ? error.message : "Unknown error"}` };
  }
}

/**
 * Execute a create ticket action
 */
async function executeCreateTicket(action: AgentAction): Promise<ExecutionResult> {
  const data = action.actionData as {
    reviewId?: string;
    title: string;
    description: string;
    category: string;
    priority: string;
  };

  try {
    const ticket: NewInternalTicket = {
      locationId: action.locationId,
      reviewId: data.reviewId || null,
      title: data.title,
      description: data.description,
      category: data.category as "service" | "product" | "staff" | "facility" | "pricing" | "other",
      priority: data.priority as "urgent" | "high" | "medium" | "low",
      status: "open",
      suggestedAction: action.reasoning,
    };

    const [created] = await db.insert(internalTickets).values(ticket).returning();

    return {
      success: true,
      message: "Ticket created successfully",
      data: { ticketId: created.id },
    };
  } catch (error) {
    logError("[ActionExecutor] Error creating ticket:", error);
    return { success: false, message: `Error: ${error instanceof Error ? error.message : "Unknown error"}` };
  }
}

/**
 * Execute a send alert action
 */
async function executeSendAlert(action: AgentAction): Promise<ExecutionResult> {
  const data = action.actionData as {
    alertType: string;
    severity?: string;
    description?: string;
    [key: string]: unknown;
  };

  try {
    // Trigger notification event
    await inngest.send({
      name: "app/notification.send",
      data: {
        locationId: action.locationId,
        title: `Alert: ${data.alertType.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}`,
        body: data.description || action.reasoning,
        priority: data.severity === "critical" ? "urgent" : data.severity === "warning" ? "important" : "opportunity",
        category: data.alertType,
        actionUrl: `/locations/${action.locationId}/analytics`,
        metadata: data,
      },
    });

    return {
      success: true,
      message: "Alert sent successfully",
      data: { alertType: data.alertType },
    };
  } catch (error) {
    logError("[ActionExecutor] Error sending alert:", error);
    // Don't fail if notification fails - log and continue
    return {
      success: true,
      message: "Alert logged (notification system not available)",
      data: { alertType: data.alertType, logged: true },
    };
  }
}

/**
 * Execute a create post action
 */
async function executeCreatePost(action: AgentAction): Promise<ExecutionResult> {
  const data = action.actionData as {
    summary: string;
    topicType: string;
    callToAction?: {
      actionType: string;
      url?: string;
    };
  };

  try {
    // Trigger post creation via Inngest
    await inngest.send({
      name: "app/post.create",
      data: {
        locationId: action.locationId,
        summary: data.summary,
        topicType: data.topicType || "STANDARD",
        callToAction: data.callToAction,
        source: "autonomous_agent",
      },
    });

    return {
      success: true,
      message: "Post creation queued",
      data: { topicType: data.topicType },
    };
  } catch (error) {
    logError("[ActionExecutor] Error creating post:", error);
    return { success: false, message: `Error: ${error instanceof Error ? error.message : "Unknown error"}` };
  }
}

/**
 * Main executor function - routes to specific executors based on action type
 */
export async function executeAction(action: AgentAction): Promise<ExecutionResult> {
  const actionType = action.actionType as ActionType;

  let result: ExecutionResult;

  switch (actionType) {
    case "reply_to_review":
      result = await executeReplyToReview(action);
      break;

    case "create_ticket":
      result = await executeCreateTicket(action);
      break;

    case "send_alert":
      result = await executeSendAlert(action);
      break;

    case "create_post":
      result = await executeCreatePost(action);
      break;

    case "update_hours":
    case "analyze_reviews":
      // Not implemented yet
      result = { success: false, message: "Action type not yet implemented" };
      break;

    default:
      result = { success: false, message: `Unknown action type: ${actionType}` };
  }

  // Mark action as executed
  await markActionExecuted(action.id, result.success, result.data);

  return result;
}

/**
 * Execute all approved actions
 */
export async function executeApprovedActions(): Promise<{
  executed: number;
  successful: number;
  failed: number;
  results: Array<{ actionId: string; success: boolean; message: string }>;
}> {
  const { getApprovedActionsForExecution } = await import("./index");
  const approvedActions = await getApprovedActionsForExecution();

  const results: Array<{ actionId: string; success: boolean; message: string }> = [];
  let successful = 0;
  let failed = 0;

  for (const action of approvedActions) {
    const result = await executeAction(action);
    results.push({
      actionId: action.id,
      success: result.success,
      message: result.message,
    });

    if (result.success) {
      successful++;
    } else {
      failed++;
    }
  }

  return {
    executed: approvedActions.length,
    successful,
    failed,
    results,
  };
}
