"use client";

import {
  PendingApprovalsBanner,
  type PendingAction,
} from "@/components/agent/pending-approvals-banner";

interface OverviewHeaderProps {
  readonly locationId: string;
  readonly pendingReviewActions: ReadonlyArray<PendingAction>;
}

/**
 * OverviewHeader Component
 *
 * Conditionally renders a pending approvals banner when there are review actions requiring approval.
 * Returns null early when there are no pending actions to avoid rendering empty UI.
 *
 * @param props - OverviewHeaderProps
 * @param props.locationId - UUID of the location for routing/context
 * @param props.pendingReviewActions - Array of pending review actions to display
 * @returns PendingApprovalsBanner component when there are pending actions, null otherwise
 *
 * @example
 * ```tsx
 * <OverviewHeader
 *   locationId={location.id}
 *   pendingReviewActions={pendingActions}
 * />
 * ```
 */
export function OverviewHeader({
  locationId,
  pendingReviewActions,
}: OverviewHeaderProps) {
  if (pendingReviewActions.length === 0) return null;

  return (
    <PendingApprovalsBanner
      locationId={locationId}
      type="reviews"
      pendingActions={pendingReviewActions}
      className="shrink-0"
    />
  );
}
