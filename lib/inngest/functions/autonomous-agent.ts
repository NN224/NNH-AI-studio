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
import { locations, agentActions } from "@/lib/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import {
  getEnabledLocations,
  runAutonomousCheck,
  type AutonomousSettings,
  DEFAULT_AUTONOMOUS_SETTINGS,
} from "@/lib/ai/autonomous";
import { executeAction } from "@/lib/ai/autonomous/action-executor";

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
    const enabledLocations = await step.run("get-enabled-locations", async () => {
      return getEnabledLocations();
    });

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
  }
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
      return { status: "skipped", message: "Autonomous mode is disabled for this location" };
    }

    // Step 2: Run the autonomous check pipeline
    // Convert date strings back to Date objects (Inngest serializes dates as strings)
    // Use type assertion since runAutonomousCheck primarily uses locationId and autonomousSettings
    const locationWithDates = {
      ...location,
      createdAt: new Date(location.createdAt),
      updatedAt: new Date(location.updatedAt),
      // Handle nested settings.dna dates if present
      settings: location.settings ? {
        ...location.settings,
        dna: location.settings.dna ? {
          ...location.settings.dna,
          createdAt: new Date(location.settings.dna.createdAt),
          updatedAt: new Date(location.settings.dna.updatedAt),
          lastOptimizedAt: location.settings.dna.lastOptimizedAt
            ? new Date(location.settings.dna.lastOptimizedAt)
            : null,
        } : undefined,
      } : null,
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
              isNull(agentActions.executedAt)
            )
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
      summary: results.anomalies.length > 0
        ? `Detected ${results.anomalies.length} anomalies, created ${results.actionsCreated} actions`
        : results.actionsCreated > 0
        ? `Created ${results.actionsCreated} suggested actions`
        : "No issues detected",
    };
  }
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
      return { status: "skipped", message: `Action status is ${action.status}, not approved` };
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
  }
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
    const { locationId, userId } = event.data;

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
        message: "Autonomous mode is not enabled for this location. Enable it first.",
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
  }
);
