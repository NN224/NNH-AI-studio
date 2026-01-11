/**
 * NNH AI Studio - Autonomous Agent Inngest Functions
 *
 * Background jobs for the autonomous AI agent:
 * 1. Scheduler - Runs every 15 minutes to check all enabled locations
 * 2. Location Check - Runs monitors and anomaly detection for a single location
 * 3. Action Executor - Executes approved agent actions
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { locations, agentActions, businessDna } from "@/lib/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import {
  getEnabledLocations,
  runAutonomousCheck,
  createPendingAction,
  getActionsCountToday,
  type AutonomousSettings,
  DEFAULT_AUTONOMOUS_SETTINGS,
} from "@/lib/ai/autonomous";
import { executeAction } from "@/lib/ai/autonomous/action-executor";
import { generateReviewReply } from "@/lib/ai/generate-reply";
import type { BusinessDNA, Location } from "@/lib/db/schema";

/**
 * Autonomous Agent Scheduler
 * Runs every 15 minutes to fan out checks to all enabled locations
 */
export const autonomousAgentScheduler = inngest.createFunction(
  {
    id: "autonomous-agent-scheduler",
    name: "Autonomous: Scheduler (15 min)",
  },
  { cron: "*/15 * * * *" }, // Every 15 minutes
  async ({ step }) => {
    // Get all locations with autonomous mode enabled
    const enabledLocations = await step.run(
      "get-enabled-locations",
      async () => {
        return getEnabledLocations();
      },
    );

    if (enabledLocations.length === 0) {
      return {
        status: "no_locations",
        message: "No locations have autonomous mode enabled",
      };
    }

    // Fan out to individual location checks
    const events = enabledLocations.map((location) => ({
      name: "app/autonomous.check_location" as const,
      data: {
        locationId: location.id,
        locationName: location.locationName,
      },
    }));

    await step.sendEvent("fan-out-location-checks", events);

    return {
      status: "scheduled",
      locationsCount: enabledLocations.length,
      message: `Scheduled autonomous checks for ${enabledLocations.length} locations`,
    };
  },
);

/**
 * Autonomous Location Check
 * Runs all monitors and anomaly detection for a single location
 */
export const autonomousLocationCheck = inngest.createFunction(
  {
    id: "autonomous-location-check",
    name: "Autonomous: Location Check",
    concurrency: {
      limit: 3,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/autonomous.check_location" },
  async ({ event, step }) => {
    const { locationId, locationName } = event.data;

    // Step 1: Get location details
    const location = await step.run("get-location", async () => {
      const [loc] = await db
        .select()
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);
      return loc;
    });

    if (!location) {
      return { status: "error", message: "Location not found" };
    }

    if (!location.autonomousEnabled) {
      return {
        status: "skipped",
        message: "Autonomous mode is disabled for this location",
      };
    }

    // Step 2: Run the autonomous check pipeline
    // Convert date strings back to Date objects (Inngest serializes dates as strings)
    // Use type assertion since runAutonomousCheck primarily uses locationId and autonomousSettings
    const locationWithDates = {
      ...location,
      createdAt: new Date(location.createdAt),
      updatedAt: new Date(location.updatedAt),
      // Handle nested settings.dna dates if present
      settings: location.settings
        ? {
            ...location.settings,
            dna: location.settings.dna
              ? {
                  ...location.settings.dna,
                  createdAt: new Date(location.settings.dna.createdAt),
                  updatedAt: new Date(location.settings.dna.updatedAt),
                  lastOptimizedAt: location.settings.dna.lastOptimizedAt
                    ? new Date(location.settings.dna.lastOptimizedAt)
                    : null,
                }
              : undefined,
          }
        : null,
    } as Parameters<typeof runAutonomousCheck>[0];
    const results = await step.run("run-autonomous-check", async () => {
      return runAutonomousCheck(locationWithDates);
    });

    // Step 3: If there are approved actions that don't require approval, trigger execution
    if (results.actionsCreated > 0) {
      // Check for auto-executable actions
      const autoActions = await step.run("get-auto-actions", async () => {
        return db
          .select()
          .from(agentActions)
          .where(
            and(
              eq(agentActions.locationId, locationId),
              eq(agentActions.status, "approved"),
              eq(agentActions.requiresApproval, false),
              isNull(agentActions.executedAt),
            ),
          );
      });

      if (autoActions.length > 0) {
        // Trigger execution events
        const execEvents = autoActions.map((action) => ({
          name: "app/autonomous.execute_action" as const,
          data: {
            actionId: action.id,
            actionType: action.actionType,
            locationId: action.locationId,
          },
        }));

        await step.sendEvent("trigger-auto-execute", execEvents);
      }
    }

    return {
      status: "success",
      locationId,
      locationName,
      monitorsRun: results.monitorsRun,
      anomaliesDetected: results.anomalies.length,
      actionsCreated: results.actionsCreated,
      summary:
        results.anomalies.length > 0
          ? `Detected ${results.anomalies.length} anomalies, created ${results.actionsCreated} actions`
          : results.actionsCreated > 0
            ? `Created ${results.actionsCreated} suggested actions`
            : "No issues detected",
    };
  },
);

/**
 * Autonomous Action Executor
 * Executes a single approved agent action
 */
export const autonomousActionExecutor = inngest.createFunction(
  {
    id: "autonomous-action-executor",
    name: "Autonomous: Execute Action",
    concurrency: {
      limit: 2,
      key: "event.data.locationId",
    },
    retries: 3,
  },
  { event: "app/autonomous.execute_action" },
  async ({ event, step }) => {
    const { actionId, actionType, locationId } = event.data;

    // Step 1: Get the action
    const action = await step.run("get-action", async () => {
      const [a] = await db
        .select()
        .from(agentActions)
        .where(eq(agentActions.id, actionId))
        .limit(1);
      return a;
    });

    if (!action) {
      return { status: "error", message: "Action not found" };
    }

    if (action.status !== "approved") {
      return {
        status: "skipped",
        message: `Action status is ${action.status}, not approved`,
      };
    }

    if (action.executedAt) {
      return { status: "skipped", message: "Action already executed" };
    }

    // Step 2: Execute the action
    // Convert date strings back to Date objects (Inngest serializes dates as strings)
    const actionWithDates = {
      ...action,
      createdAt: new Date(action.createdAt),
      updatedAt: new Date(action.updatedAt),
      executedAt: action.executedAt ? new Date(action.executedAt) : null,
      decidedAt: action.decidedAt ? new Date(action.decidedAt) : null,
      expiresAt: action.expiresAt ? new Date(action.expiresAt) : null,
    };
    const result = await step.run("execute-action", async () => {
      return executeAction(actionWithDates);
    });

    return {
      status: result.success ? "success" : "failed",
      actionId,
      actionType,
      locationId,
      message: result.message,
      data: result.data,
    };
  },
);

/**
 * Manual trigger for autonomous check on a specific location
 * Can be called from the dashboard or API
 */
export const triggerAutonomousCheck = inngest.createFunction(
  {
    id: "trigger-autonomous-check",
    name: "Autonomous: Manual Trigger",
  },
  { event: "app/autonomous.trigger" },
  async ({ event, step }) => {
    const { locationId } = event.data;

    // Verify location exists and has autonomous enabled
    const location = await step.run("verify-location", async () => {
      const [loc] = await db
        .select()
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);
      return loc;
    });

    if (!location) {
      return { status: "error", message: "Location not found" };
    }

    if (!location.autonomousEnabled) {
      return {
        status: "error",
        message:
          "Autonomous mode is not enabled for this location. Enable it first.",
      };
    }

    // Trigger the check
    await step.sendEvent("trigger-check", {
      name: "app/autonomous.check_location",
      data: {
        locationId,
        locationName: location.locationName,
      },
    });

    return {
      status: "triggered",
      locationId,
      message: "Autonomous check has been triggered",
    };
  },
);

/**
 * Handle New Review - Autonomous agent processing for new reviews
 *
 * Triggered when a new review is synced from Google.
 *
 * Flow:
 * 1. Check if location has autonomous mode enabled
 * 2. Check review rating (4-5 stars vs 1-3 stars)
 * 3. Check autonomousSettings (autoReplyPositive, autoReplyNegative)
 * 4. Generate AI reply using generateReviewReply (with Business DNA)
 * 5. Create agent action with appropriate status (pending_approval or approved)
 */
export const handleNewReview = inngest.createFunction(
  {
    id: "handle-new-review",
    name: "Autonomous: Handle New Review",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/review.created" },
  async ({ event, step }) => {
    const { reviewId, locationId, starRating, reviewerName, comment } =
      event.data;

    // Step 1: Get location with autonomous settings and Business DNA
    const locationData = await step.run("get-location-data", async () => {
      const [data] = await db
        .select({
          locationId: locations.id,
          locationName: locations.locationName,
          autonomousEnabled: locations.autonomousEnabled,
          autonomousSettings: locations.autonomousSettings,
          // Business DNA fields
          dnaId: businessDna.id,
          dnaVoiceTone: businessDna.voiceTone,
          dnaLanguageStyle: businessDna.languageStyle,
          dnaUseEmojis: businessDna.useEmojis,
          dnaSignature: businessDna.signature,
          dnaBusinessType: businessDna.businessType,
          dnaKeyServices: businessDna.keyServices,
          dnaContactPhone: businessDna.contactPhone,
          dnaContactEmail: businessDna.contactEmail,
          dnaRefundPolicy: businessDna.refundPolicy,
          dnaBookingPolicy: businessDna.bookingPolicy,
          dnaNeverMention: businessDna.neverMention,
          dnaAllowDiscountOffers: businessDna.allowDiscountOffers,
          dnaKnowledgeBase: businessDna.knowledgeBase,
        })
        .from(locations)
        .leftJoin(businessDna, eq(locations.id, businessDna.locationId))
        .where(eq(locations.id, locationId))
        .limit(1);

      return data;
    });

    if (!locationData) {
      return { status: "error", message: "Location not found" };
    }

    // Step 2: Check if autonomous mode is enabled
    if (!locationData.autonomousEnabled) {
      return {
        status: "skipped",
        message: "Autonomous mode is disabled for this location",
      };
    }

    // Step 3: Get autonomous settings (with defaults)
    const settings =
      (locationData.autonomousSettings as AutonomousSettings | null) ??
      DEFAULT_AUTONOMOUS_SETTINGS;

    // Step 4: Determine review type
    const isPositiveReview = starRating >= 4; // 4-5 stars
    const isNegativeReview = starRating <= 3; // 1-3 stars

    // Step 5: Check if auto-reply should be processed
    const shouldProcess =
      (isPositiveReview && settings.autoReplyPositive) ||
      (isNegativeReview && settings.autoReplyNegative);

    if (!shouldProcess) {
      return {
        status: "skipped",
        message: `Auto-reply is disabled for ${isPositiveReview ? "positive" : "negative"} reviews`,
      };
    }

    // Step 6: Check daily action limit
    const actionsToday = await step.run("check-daily-limit", async () => {
      return getActionsCountToday(locationId);
    });

    if (actionsToday >= settings.maxActionsPerDay) {
      return {
        status: "skipped",
        message: `Daily action limit (${settings.maxActionsPerDay}) reached`,
      };
    }

    // Step 7: Build Business DNA object for generateReviewReply
    // Convert from DB format to BusinessDNA type expected by generateReviewReply
    const dnaObject = locationData.dnaId
      ? ({
          id: locationData.dnaId,
          locationId: locationData.locationId,
          voiceTone: (locationData.dnaVoiceTone || "friendly") as
            | "formal"
            | "casual"
            | "friendly"
            | "witty"
            | "empathetic",
          languageStyle: (locationData.dnaLanguageStyle || "modern") as
            | "modern"
            | "traditional"
            | "direct",
          useEmojis: locationData.dnaUseEmojis ?? true,
          signature: locationData.dnaSignature,
          businessType: locationData.dnaBusinessType || "business",
          keyServices: (locationData.dnaKeyServices as string[]) || [],
          contactPhone: locationData.dnaContactPhone,
          contactEmail: locationData.dnaContactEmail,
          refundPolicy: locationData.dnaRefundPolicy,
          bookingPolicy: locationData.dnaBookingPolicy,
          neverMention: (locationData.dnaNeverMention as string[]) || [],
          allowDiscountOffers: locationData.dnaAllowDiscountOffers ?? false,
          knowledgeBase: locationData.dnaKnowledgeBase,
          isActive: true,
          version: 1,
          lastOptimizedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as import("@/lib/db/schema").BusinessDNA)
      : null;

    // Step 8: Generate AI reply using generateReviewReply (with Business DNA)
    const aiReplyResult = await step.run("generate-ai-reply", async () => {
      return generateReviewReply(
        {
          reviewerName,
          comment,
          rating: starRating,
        },
        locationData.locationName || "Our Business",
        dnaObject,
        locationId,
      );
    });

    if (!aiReplyResult.success || !aiReplyResult.reply) {
      return {
        status: "error",
        message: aiReplyResult.error || "Failed to generate AI reply",
      };
    }

    // Step 9: Use AI self-evaluation for confidence score (instead of fixed values)
    // The AI evaluates its own reply quality and provides a confidence score
    const confidenceScore = aiReplyResult.confidence ?? 0.8; // Fallback to 0.8 if not provided
    const aiReasoning = aiReplyResult.reasoning || "";

    // Step 10: Build Location object for createPendingAction (needed for auto-reply check)
    const locationForAction = {
      id: locationId,
      locationName: locationData.locationName,
      autonomousEnabled: locationData.autonomousEnabled,
      autonomousSettings: locationData.autonomousSettings,
    } as Location;

    // Step 11: Create agent action using createPendingAction
    // This function will check auto-reply settings and guardrails to determine if approval is required
    const action = await step.run("create-agent-action", async () => {
      // Build reasoning with AI self-evaluation if available
      const baseReasoning = isPositiveReview
        ? `New ${starRating}-star review from ${reviewerName}. AI generated a personalized thank you response using Business DNA.`
        : `New ${starRating}-star review from ${reviewerName} requires attention. AI generated an empathetic response using Business DNA.`;

      const fullReasoning = aiReasoning
        ? `${baseReasoning} AI confidence: ${(confidenceScore * 100).toFixed(0)}% - ${aiReasoning}`
        : baseReasoning;

      return createPendingAction(
        locationId,
        {
          type: "reply_to_review",
          data: {
            reviewId,
            reviewerName,
            starRating,
            originalComment: comment,
            suggestedReply: aiReplyResult.reply!,
          },
          reasoning: fullReasoning,
          confidenceScore,
        },
        reviewId,
        undefined,
        locationForAction,
      );
    });

    // Step 12: If action is auto-approved and doesn't require approval, trigger execution
    if (action && action.status === "approved" && !action.requiresApproval) {
      await step.sendEvent("trigger-auto-execute", {
        name: "app/autonomous.execute_action",
        data: {
          actionId: action.id,
          actionType: action.actionType,
          locationId: action.locationId,
        },
      });
    }

    if (!action) {
      return {
        status: "skipped",
        reviewId,
        locationId,
        starRating,
        message: "Action was not created (likely duplicate)",
      };
    }

    return {
      status: "success",
      reviewId,
      locationId,
      starRating,
      actionId: action.id,
      actionStatus: action.status,
      requiresApproval: action.requiresApproval,
      message: `Created ${action.status === "approved" ? "approved" : "pending"} action for ${starRating}-star review`,
    };
  },
);
