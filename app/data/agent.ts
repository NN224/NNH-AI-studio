// app/data/agent.ts
// Data Access Layer for Autonomous Agent Dashboard
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { agentActions, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc, sql, count, ne, gte } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// ============================================================================
// Types
// ============================================================================

/**
 * Agent action with all details
 */
export type AgentActionData = {
  id: string;
  locationId: string;
  actionType: string;
  actionData: Record<string, unknown>;
  reasoning: string;
  confidenceScore: number;
  priority: string;
  status: string;
  requiresApproval: boolean;
  userDecision: string | null;
  userFeedback: string | null;
  executedAt: Date | null;
  executionResult: Record<string, unknown> | null;
  outcomeSuccess: boolean | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  decidedAt: Date | null;
};

/**
 * Agent dashboard statistics
 */
export type AgentDashboardStats = {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  executedCount: number;
  failedCount: number;
  todayActions: number;
};

/**
 * Agent dashboard data result
 */
export type AgentDashboardData = {
  location: {
    id: string;
    locationName: string;
    autonomousEnabled: boolean;
    autonomousSettings: {
      autoReplyPositive: boolean;
      autoReplyNegative: boolean;
      monitorRatings: boolean;
      createTickets: boolean;
      notifyOnAnomaly: boolean;
      maxActionsPerDay: number;
      requireApprovalFor: string[];
    } | null;
  };
  stats: AgentDashboardStats;
  pendingActions: AgentActionData[];
  history: AgentActionData[];
};

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get agent dashboard data for a location
 *
 * Fetches:
 * - Location info and autonomous settings
 * - Statistics (pending, approved, rejected, executed, failed, today)
 * - Pending actions (awaiting approval)
 * - Recent history (last 20 actions)
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the locations → google_accounts relationship.
 *
 * @param locationId - UUID of the location to fetch agent data for
 * @returns {Promise<AgentDashboardData | null>} Agent dashboard data, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const agentData = await getAgentDashboardData(locationId);
 * if (!agentData) {
 *   notFound(); // Handle 404
 * }
 * // Use agentData.location, agentData.stats, agentData.pendingActions, agentData.history
 * ```
 */
export const getAgentDashboardData = cache(
  async (locationId: string): Promise<AgentDashboardData | null> => {
    // 1. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const userId = user.id;

    // 2. Fetch location with ownership verification
    const locationData = await db
      .select({
        locationId: locations.id,
        locationName: locations.locationName,
        autonomousEnabled: locations.autonomousEnabled,
        autonomousSettings: locations.autonomousSettings,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
      )
      .limit(1);

    if (locationData.length === 0) {
      return null; // Not found or unauthorized
    }

    const location = locationData[0];

    // 3. Fetch statistics using aggregation
    const statsResult = await db
      .select({
        status: agentActions.status,
        count: count(),
      })
      .from(agentActions)
      .where(eq(agentActions.locationId, locationId))
      .groupBy(agentActions.status);

    // Calculate stats
    const statsMap = new Map<string, number>();
    statsResult.forEach((s) => {
      if (s.status) {
        statsMap.set(s.status, Number(s.count) || 0);
      }
    });

    // Get today's actions count
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayActionsResult = await db
      .select({ count: count() })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          gte(agentActions.createdAt, today),
        ),
      );

    const todayActions = Number(todayActionsResult[0]?.count ?? 0);

    const stats: AgentDashboardStats = {
      pendingCount: statsMap.get("pending_approval") ?? 0,
      approvedCount: statsMap.get("approved") ?? 0,
      rejectedCount: statsMap.get("rejected") ?? 0,
      executedCount: statsMap.get("executed") ?? 0,
      failedCount: statsMap.get("failed") ?? 0,
      todayActions,
    };

    // 4. Fetch pending actions (awaiting approval)
    const pendingActionsData = await db
      .select({
        id: agentActions.id,
        locationId: agentActions.locationId,
        actionType: agentActions.actionType,
        actionData: agentActions.actionData,
        reasoning: agentActions.reasoning,
        confidenceScore: agentActions.confidenceScore,
        priority: agentActions.priority,
        status: agentActions.status,
        requiresApproval: agentActions.requiresApproval,
        userDecision: agentActions.userDecision,
        userFeedback: agentActions.userFeedback,
        executedAt: agentActions.executedAt,
        executionResult: agentActions.executionResult,
        outcomeSuccess: agentActions.outcomeSuccess,
        expiresAt: agentActions.expiresAt,
        createdAt: agentActions.createdAt,
        updatedAt: agentActions.updatedAt,
        decidedAt: agentActions.decidedAt,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          eq(agentActions.status, "pending_approval"),
        ),
      )
      .orderBy(desc(agentActions.createdAt))
      .limit(50); // Limit to 50 pending actions

    const pendingActions: AgentActionData[] = pendingActionsData.map(
      (action) => ({
        id: action.id,
        locationId: action.locationId,
        actionType: action.actionType,
        actionData: (action.actionData as Record<string, unknown>) ?? {},
        reasoning: action.reasoning,
        confidenceScore: Number(action.confidenceScore),
        priority: action.priority,
        status: action.status,
        requiresApproval: action.requiresApproval,
        userDecision: action.userDecision,
        userFeedback: action.userFeedback,
        executedAt: action.executedAt,
        executionResult:
          (action.executionResult as Record<string, unknown>) ?? null,
        outcomeSuccess: action.outcomeSuccess,
        expiresAt: action.expiresAt,
        createdAt: action.createdAt,
        updatedAt: action.updatedAt,
        decidedAt: action.decidedAt,
      }),
    );

    // 5. Fetch recent history (last 20 actions, excluding pending)
    const historyData = await db
      .select({
        id: agentActions.id,
        locationId: agentActions.locationId,
        actionType: agentActions.actionType,
        actionData: agentActions.actionData,
        reasoning: agentActions.reasoning,
        confidenceScore: agentActions.confidenceScore,
        priority: agentActions.priority,
        status: agentActions.status,
        requiresApproval: agentActions.requiresApproval,
        userDecision: agentActions.userDecision,
        userFeedback: agentActions.userFeedback,
        executedAt: agentActions.executedAt,
        executionResult: agentActions.executionResult,
        outcomeSuccess: agentActions.outcomeSuccess,
        expiresAt: agentActions.expiresAt,
        createdAt: agentActions.createdAt,
        updatedAt: agentActions.updatedAt,
        decidedAt: agentActions.decidedAt,
      })
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          ne(agentActions.status, "pending_approval"),
        ),
      )
      .orderBy(desc(agentActions.updatedAt))
      .limit(20);

    const history: AgentActionData[] = historyData.map((action) => ({
      id: action.id,
      locationId: action.locationId,
      actionType: action.actionType,
      actionData: (action.actionData as Record<string, unknown>) ?? {},
      reasoning: action.reasoning,
      confidenceScore: Number(action.confidenceScore),
      priority: action.priority,
      status: action.status,
      requiresApproval: action.requiresApproval,
      userDecision: action.userDecision,
      userFeedback: action.userFeedback,
      executedAt: action.executedAt,
      executionResult:
        (action.executionResult as Record<string, unknown>) ?? null,
      outcomeSuccess: action.outcomeSuccess,
      expiresAt: action.expiresAt,
      createdAt: action.createdAt,
      updatedAt: action.updatedAt,
      decidedAt: action.decidedAt,
    }));

    // 6. Parse autonomous settings
    const autonomousSettings = location.autonomousSettings as {
      autoReplyPositive: boolean;
      autoReplyNegative: boolean;
      monitorRatings: boolean;
      createTickets: boolean;
      notifyOnAnomaly: boolean;
      maxActionsPerDay: number;
      requireApprovalFor: string[];
    } | null;

    // 7. Return formatted result
    return {
      location: {
        id: location.locationId,
        locationName: location.locationName,
        autonomousEnabled: location.autonomousEnabled,
        autonomousSettings,
      },
      stats,
      pendingActions,
      history,
    };
  },
);
