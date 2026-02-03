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
  googleAccounts,
  type Location,
  type AgentAction,
  type NewAgentAction,
  type NewAnomalyDetection,
} from "@/lib/db/schema";
import {
  eq,
  and,
  desc,
  gte,
  isNull,
  count as drizzleCount,
  sql,
  or,
} from "drizzle-orm";
import { canUseAI } from "@/lib/config/subscription-plans";
import { profiles } from "@/lib/db/schema";
import { checkForAnomalies, type AnomalyResult } from "./anomaly-detector";
import { runReviewMonitor } from "./monitors/review-monitor";
import { runRatingMonitor } from "./monitors/rating-monitor";
import { inngest } from "@/lib/inngest/client";
import { logError } from '@/lib/logger/newrelic';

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
 * Check if an action requires approval based on guardrails and auto-reply settings
 */
export async function checkActionRequiresApproval(
  locationId: string,
  actionType: ActionType,
  confidenceScore: number,
  _location?: Location,
): Promise<boolean> {
  // Note: Auto-reply settings are checked in createPendingAction function
  // This function focuses on guardrails-based approval requirements

  // Get guardrails for this location and action type
  const guardrails = await db
    .select()
    .from(agentGuardrails)
    .where(
      and(
        eq(agentGuardrails.locationId, locationId),
        eq(agentGuardrails.actionType, actionType),
        eq(agentGuardrails.isActive, true),
      ),
    );

  // If no guardrails, default to requiring approval (except for auto-reply cases handled below)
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
      if (
        conditions.minConfidence &&
        confidenceScore >= conditions.minConfidence
      ) {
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
export async function getActionsCountToday(
  locationId: string,
): Promise<number> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const result = await db
    .select({ count: drizzleCount() })
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, locationId),
        gte(agentActions.createdAt, today),
      ),
    );

  return result[0]?.count ?? 0;
}

/**
 * Check if a duplicate action already exists (pending or approved)
 */
async function checkDuplicateAction(
  locationId: string,
  actionType: string,
  actionData: Record<string, unknown>,
): Promise<boolean> {
  // For send_alert actions, check by alertType
  if (actionType === "send_alert" && actionData.alertType) {
    const alertTypeValue = String(actionData.alertType);
    const existing = await db
      .select({ id: agentActions.id })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          eq(agentActions.actionType, actionType as ActionType),
          eq(agentActions.status, "pending_approval"),
          sql`${agentActions.actionData}->>'alertType' = ${alertTypeValue}`,
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return true; // Duplicate found
    }
  }

  // For reply_to_review actions, check by reviewId
  if (actionType === "reply_to_review" && actionData.reviewId) {
    const reviewIdValue = String(actionData.reviewId);
    const existing = await db
      .select({ id: agentActions.id })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          eq(agentActions.actionType, actionType as ActionType),
          or(
            eq(agentActions.status, "pending_approval"),
            eq(agentActions.status, "approved"),
          ),
          sql`${agentActions.actionData}->>'reviewId' = ${reviewIdValue}`,
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return true; // Duplicate found
    }
  }

  // For other action types, we could add more specific checks
  // For now, return false to allow creation
  return false;
}

/**
 * Create a pending action for user approval (or auto-execute if auto-reply is enabled)
 */
export async function createPendingAction(
  locationId: string,
  action: SuggestedAction,
  _sourceReviewId?: string,
  _sourceAnomalyId?: string,
  location?: Location,
): Promise<AgentAction | null> {
  let requiresApproval = true;

  // Check AI access for the location owner
  const accountProfile = await db
    .select({ subscriptionTier: profiles.subscriptionTier })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .where(eq(locations.id, locationId))
    .limit(1);

  if (accountProfile.length === 0) {
    logError(`[AUTONOMOUS] No account found for location ${locationId}`);
    return null;
  }

  const planId = accountProfile[0].subscriptionTier || "free";

  // Skip auto-reply for free tier users
  if (!canUseAI(planId)) {
    console.warn(
      `[AUTONOMOUS] Skipping AI action for free tier user, location ${locationId}`,
    );
    return null;
  }

  // For reply_to_review actions, check auto-reply settings first
  if (action.type === "reply_to_review") {
    // Get location settings
    let locationSettings: AutonomousSettings;
    if (location) {
      locationSettings =
        (location.autonomousSettings as AutonomousSettings) ??
        DEFAULT_AUTONOMOUS_SETTINGS;
    } else {
      const [locationData] = await db
        .select({ autonomousSettings: locations.autonomousSettings })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);

      locationSettings =
        (locationData?.autonomousSettings as AutonomousSettings) ??
        DEFAULT_AUTONOMOUS_SETTINGS;
    }

    // Get star rating from action data
    const actionData = action.data as {
      starRating?: number;
      reviewId?: string;
      [key: string]: unknown;
    };
    const starRating = actionData.starRating;

    // Check auto-reply settings: if enabled, don't require approval (unless guardrails override)
    if (starRating !== undefined) {
      const isPositive = starRating >= 4;
      const isNegative = starRating <= 2;

      // If auto-reply is enabled for this rating type, set requiresApproval to false
      if (
        (isPositive && locationSettings.autoReplyPositive) ||
        (isNegative && locationSettings.autoReplyNegative)
      ) {
        requiresApproval = false;
      }
    }

    // Check guardrails - they can override auto-reply settings (e.g., block all actions)
    const guardrailRequiresApproval = await checkActionRequiresApproval(
      locationId,
      action.type,
      action.confidenceScore,
      location,
    );

    // Guardrails override auto-reply: if guardrail requires approval, use that
    if (guardrailRequiresApproval) {
      requiresApproval = true;
    }
    // If guardrails allow auto-execute (guardrailRequiresApproval = false),
    // and auto-reply is enabled (requiresApproval = false), keep requiresApproval = false
  } else {
    // For other action types, use guardrails only
    requiresApproval = await checkActionRequiresApproval(
      locationId,
      action.type,
      action.confidenceScore,
      location,
    );
  }

  // Include source IDs in action data for reference
  const actionData = {
    ...action.data,
    ...(_sourceReviewId && { sourceReviewId: _sourceReviewId }),
    ...(_sourceAnomalyId && { sourceAnomalyId: _sourceAnomalyId }),
  };

  // Check for duplicate before creating
  const isDuplicate = await checkDuplicateAction(
    locationId,
    action.type,
    actionData,
  );

  if (isDuplicate) {
    // Skip creating duplicate action
    if (process.env.NODE_ENV === "development") {
      console.warn(
        `[AutonomousAgent] Skipping duplicate ${action.type} action for location ${locationId}`,
      );
    }
    return null;
  }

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
export async function runAutonomousCheck(location: Location): Promise<{
  anomalies: AnomalyResult[];
  actionsCreated: number;
  monitorsRun: string[];
}> {
  const settings =
    (location.autonomousSettings as AutonomousSettings) ??
    DEFAULT_AUTONOMOUS_SETTINGS;
  const results = {
    anomalies: [] as AnomalyResult[],
    actionsCreated: 0,
    monitorsRun: [] as string[],
  };

  // Check daily limit
  const actionsToday = await getActionsCountToday(location.id);
  if (actionsToday >= settings.maxActionsPerDay) {
    return results;
  }

  // 1. Run review monitor
  const reviewResults = await runReviewMonitor(location, settings);
  results.monitorsRun.push("review-monitor");
  for (const action of reviewResults.suggestedActions) {
    const created = await createPendingAction(
      location.id,
      action,
      reviewResults.reviewId,
      undefined,
      location,
    );
    if (created) {
      results.actionsCreated++;

      // If action is approved (auto-reply enabled), trigger execution
      if (created.status === "approved" && !created.requiresApproval) {
        try {
          // Trigger execution via Inngest
          await inngest.send({
            name: "app/autonomous.execute_action",
            data: {
              actionId: created.id,
              actionType: created.actionType,
              locationId: created.locationId,
            },
          });

          if (process.env.NODE_ENV === "development") {
            console.warn(
              `[AutonomousAgent] Auto-executing ${created.actionType} action ${created.id} (auto-reply enabled)`,
            );
          }
        } catch (error) {
          logError(
            `[AutonomousAgent] Error triggering auto-execution for action ${created.id}:`,
            error,
          );
          // Don't fail the entire process if execution trigger fails
        }
      }
    }
  }

  // 2. Run rating monitor
  if (settings.monitorRatings) {
    const ratingResults = await runRatingMonitor(location);
    results.monitorsRun.push("rating-monitor");
    for (const action of ratingResults.suggestedActions) {
      const created = await createPendingAction(
        location.id,
        action,
        undefined,
        undefined,
        location,
      );
      if (created) {
        results.actionsCreated++;
      }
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

    const [created] = await db
      .insert(anomalyDetections)
      .values(newAnomaly)
      .returning();

    // Create alert action if configured
    if (settings.notifyOnAnomaly) {
      const actionCreated = await createPendingAction(
        location.id,
        {
          type: "send_alert",
          data: {
            alertType: `anomaly_${anomaly.type}`,
            anomalyType: anomaly.type,
            severity: anomaly.severity,
            description: anomaly.description,
          },
          reasoning: `Anomaly detected: ${anomaly.description}`,
          confidenceScore: 0.95,
        },
        undefined,
        created.id,
        location,
      );
      if (actionCreated) {
        results.actionsCreated++;
      }
    }
  }

  return results;
}

/**
 * Get pending actions for a location
 */
export async function getPendingActions(
  locationId: string,
): Promise<AgentAction[]> {
  return db
    .select()
    .from(agentActions)
    .where(
      and(
        eq(agentActions.locationId, locationId),
        eq(agentActions.status, "pending_approval"),
      ),
    )
    .orderBy(desc(agentActions.createdAt));
}

/**
 * Approve an action
 */
export async function approveAction(
  actionId: string,
  userId: string,
  modifications?: Record<string, unknown>,
): Promise<AgentAction> {
  // Get current action if modifications are provided
  let actionData: Record<string, unknown> | undefined;
  if (modifications) {
    const [current] = await db
      .select()
      .from(agentActions)
      .where(eq(agentActions.id, actionId));

    if (
      current &&
      typeof current.actionData === "object" &&
      current.actionData !== null
    ) {
      actionData = {
        ...(current.actionData as Record<string, unknown>),
        ...modifications,
      };
    }
  }

  const [updated] = await db
    .update(agentActions)
    .set({
      status: "approved" as const,
      userDecision: "approve",
      decidedBy: userId,
      decidedAt: new Date(),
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
  reason?: string,
): Promise<AgentAction> {
  const [updated] = await db
    .update(agentActions)
    .set({
      status: "rejected" as const,
      userDecision: "reject" as const,
      userFeedback: reason || null,
      decidedBy: userId,
      decidedAt: new Date(),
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
      and(eq(agentActions.status, "approved"), isNull(agentActions.executedAt)),
    )
    .orderBy(agentActions.createdAt);
}

/**
 * Mark action as executed
 */
export async function markActionExecuted(
  actionId: string,
  success: boolean,
  outcome?: Record<string, unknown>,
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
