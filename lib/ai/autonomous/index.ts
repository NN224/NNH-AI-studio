/**
 * NNH AI Studio - Autonomous Agent System
 *
 * AI Agent that works 24/7 to:
 * 1. Monitor new reviews and ratings
 * 2. Detect anomalies in business metrics
 * 3. Suggest and execute actions based on guardrails
 * 4. Learn from user decisions to improve over time
 *
 * Architecture:
 * ┌─────────────────────────────────────────────────────────┐
 * │                  Autonomous Scheduler                   │
 * │              (Cron: every 15 minutes)                   │
 * └─────────────────────┬───────────────────────────────────┘
 *                       │ Fan-out to enabled locations
 *                       ▼
 * ┌─────────────────────────────────────────────────────────┐
 * │              Location Check Pipeline                     │
 * │  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
 * │  │ Monitors │→ │ Anomaly  │→ │  Action Generator    │  │
 * │  │(Review,  │  │ Detector │  │(Check guardrails,    │  │
 * │  │ Rating)  │  │          │  │ suggest or execute)  │  │
 * │  └──────────┘  └──────────┘  └──────────────────────┘  │
 * └─────────────────────────────────────────────────────────┘
 */

import { db } from "@/lib/db";
import {
  locations,
  agentActions,
  agentGuardrails,
  anomalyDetections,
  reviews,
  type Location,
  type AgentAction,
  type NewAgentAction,
  type AgentGuardrail,
  type NewAnomalyDetection,
} from "@/lib/db/schema";
import { eq, and, desc, gte, isNull, sql, count as drizzleCount } from "drizzle-orm";
import { checkForAnomalies, type AnomalyResult } from "./anomaly-detector";
import { runReviewMonitor } from "./monitors/review-monitor";
import { runRatingMonitor } from "./monitors/rating-monitor";

// Types for autonomous settings
export interface AutonomousSettings {
  autoReplyPositive: boolean;
  autoReplyNegative: boolean;
  monitorRatings: boolean;
  createTickets: boolean;
  notifyOnAnomaly: boolean;
  maxActionsPerDay: number;
  requireApprovalFor: string[];
}

export const DEFAULT_AUTONOMOUS_SETTINGS: AutonomousSettings = {
  autoReplyPositive: false,
  autoReplyNegative: false,
  monitorRatings: true,
  createTickets: true,
  notifyOnAnomaly: true,
  maxActionsPerDay: 10,
  requireApprovalFor: ["reply_to_review", "create_post", "delete_post"],
};

// Action types the agent can take (must match agentActionTypeEnum in schema)
export type ActionType =
  | "reply_to_review"
  | "create_post"
  | "update_hours"
  | "create_ticket"
  | "send_alert"
  | "analyze_reviews";

export interface SuggestedAction {
  type: ActionType;
  data: Record<string, unknown>;
  reasoning: string;
  confidenceScore: number;
}

/**
 * Get all locations with autonomous mode enabled
 */
export async function getEnabledLocations(): Promise<Location[]> {
  return db
    .select()
    .from(locations)
    .where(eq(locations.autonomousEnabled, true));
}

/**
 * Check if an action requires approval based on guardrails
 */
export async function checkActionRequiresApproval(
  locationId: string,
  actionType: ActionType,
  confidenceScore: number
): Promise<boolean> {
  // Get guardrails for this location and action type
  const guardrails = await db
    .select()
    .from(agentGuardrails)
    .where(
      and(
        eq(agentGuardrails.locationId, locationId),
        eq(agentGuardrails.actionType, actionType),
        eq(agentGuardrails.isActive, true)
      )
    );

  // If no guardrails, default to requiring approval
  if (guardrails.length === 0) {
    return true;
  }

  // Check each guardrail
  for (const guardrail of guardrails) {
    const conditions = guardrail.conditions as {
      minConfidence?: number;
      starRatingMin?: number;
      starRatingMax?: number;
    };

    // Check if conditions allow auto-execution
    if (guardrail.ruleType === "auto_execute") {
      // Auto-execute if confidence is high enough
      if (conditions.minConfidence && confidenceScore >= conditions.minConfidence) {
        return false; // No approval needed
      }
    } else if (guardrail.ruleType === "block") {
      // Always block this action
      return true;
    }
    // 'require_approval' is the default behavior
  }

  return true;
}

/**
 * Check daily action limit
 */
export async function getActionsCountToday(locationId: string): Promise<number> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const result = await db
    .select({ count: drizzleCount() })
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, locationId),
        gte(agentActions.createdAt, today)
      )
    );

  return result[0]?.count ?? 0;
}

/**
 * Create a pending action for user approval
 */
export async function createPendingAction(
  locationId: string,
  action: SuggestedAction,
  _sourceReviewId?: string,
  _sourceAnomalyId?: string
): Promise<AgentAction> {
  const requiresApproval = await checkActionRequiresApproval(
    locationId,
    action.type,
    action.confidenceScore
  );

  // Include source IDs in action data for reference
  const actionData = {
    ...action.data,
    ...((_sourceReviewId) && { sourceReviewId: _sourceReviewId }),
    ...((_sourceAnomalyId) && { sourceAnomalyId: _sourceAnomalyId }),
  };

  const newAction: NewAgentAction = {
    locationId,
    actionType: action.type,
    actionData,
    reasoning: action.reasoning,
    confidenceScore: action.confidenceScore,
    status: requiresApproval ? "pending_approval" : "approved",
    requiresApproval,
  };

  const [created] = await db.insert(agentActions).values(newAction).returning();
  return created;
}

/**
 * Run the autonomous check pipeline for a location
 */
export async function runAutonomousCheck(
  location: Location
): Promise<{
  anomalies: AnomalyResult[];
  actionsCreated: number;
  monitorsRun: string[];
}> {
  const settings = (location.autonomousSettings as AutonomousSettings) ?? DEFAULT_AUTONOMOUS_SETTINGS;
  const results = {
    anomalies: [] as AnomalyResult[],
    actionsCreated: 0,
    monitorsRun: [] as string[],
  };

  // Check daily limit
  const actionsToday = await getActionsCountToday(location.id);
  if (actionsToday >= settings.maxActionsPerDay) {
    console.log(`[Autonomous] Location ${location.id} reached daily limit (${actionsToday}/${settings.maxActionsPerDay})`);
    return results;
  }

  // 1. Run review monitor
  const reviewResults = await runReviewMonitor(location, settings);
  results.monitorsRun.push("review-monitor");
  for (const action of reviewResults.suggestedActions) {
    await createPendingAction(location.id, action, reviewResults.reviewId);
    results.actionsCreated++;
  }

  // 2. Run rating monitor
  if (settings.monitorRatings) {
    const ratingResults = await runRatingMonitor(location);
    results.monitorsRun.push("rating-monitor");
    for (const action of ratingResults.suggestedActions) {
      await createPendingAction(location.id, action);
      results.actionsCreated++;
    }
  }

  // 3. Check for anomalies
  const anomalies = await checkForAnomalies(location.id);
  results.anomalies = anomalies;
  results.monitorsRun.push("anomaly-detector");

  // Store detected anomalies
  for (const anomaly of anomalies) {
    const newAnomaly: NewAnomalyDetection = {
      locationId: location.id,
      anomalyType: anomaly.type,
      severity: anomaly.severity,
      description: anomaly.description,
      detectedValue: anomaly.detectedValue,
      expectedValue: anomaly.expectedValue,
    };

    const [created] = await db.insert(anomalyDetections).values(newAnomaly).returning();

    // Create alert action if configured
    if (settings.notifyOnAnomaly) {
      await createPendingAction(
        location.id,
        {
          type: "send_alert",
          data: {
            anomalyType: anomaly.type,
            severity: anomaly.severity,
            description: anomaly.description,
          },
          reasoning: `Anomaly detected: ${anomaly.description}`,
          confidenceScore: 0.95,
        },
        undefined,
        created.id
      );
      results.actionsCreated++;
    }
  }

  return results;
}

/**
 * Get pending actions for a location
 */
export async function getPendingActions(locationId: string): Promise<AgentAction[]> {
  return db
    .select()
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, locationId),
        eq(agentActions.status, "pending_approval")
      )
    )
    .orderBy(desc(agentActions.createdAt));
}

/**
 * Approve an action
 */
export async function approveAction(
  actionId: string,
  userId: string,
  modifications?: Record<string, unknown>
): Promise<AgentAction> {
  // Get current action if modifications are provided
  let actionData: Record<string, unknown> | undefined;
  if (modifications) {
    const [current] = await db
      .select()
      .from(agentActions)
      .where(eq(agentActions.id, actionId));

    if (current && typeof current.actionData === 'object' && current.actionData !== null) {
      actionData = { ...(current.actionData as Record<string, unknown>), ...modifications };
    }
  }

  const [updated] = await db
    .update(agentActions)
    .set({
      status: "approved" as const,
      userDecision: "approve",
      updatedAt: new Date(),
      ...(actionData && { actionData }),
    })
    .where(eq(agentActions.id, actionId))
    .returning();

  return updated;
}

/**
 * Reject an action
 */
export async function rejectAction(
  actionId: string,
  userId: string,
  reason?: string
): Promise<AgentAction> {
  const [updated] = await db
    .update(agentActions)
    .set({
      status: "rejected" as const,
      userDecision: "reject" as const,
      updatedAt: new Date(),
    })
    .where(eq(agentActions.id, actionId))
    .returning();

  return updated;
}

/**
 * Get approved actions ready for execution
 */
export async function getApprovedActionsForExecution(): Promise<AgentAction[]> {
  return db
    .select()
    .from(agentActions)
    .where(
      and(
        eq(agentActions.status, "approved"),
        isNull(agentActions.executedAt)
      )
    )
    .orderBy(agentActions.createdAt);
}

/**
 * Mark action as executed
 */
export async function markActionExecuted(
  actionId: string,
  success: boolean,
  outcome?: Record<string, unknown>
): Promise<void> {
  await db
    .update(agentActions)
    .set({
      status: success ? "executed" : "failed",
      executedAt: new Date(),
      outcomeSuccess: success,
      executionResult: outcome ?? null,
      updatedAt: new Date(),
    })
    .where(eq(agentActions.id, actionId));
}
