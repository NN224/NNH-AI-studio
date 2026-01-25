"use client";

import {
  PendingApprovalsBanner,
  type PendingAction,
} from "@/components/agent/pending-approvals-banner";

interface OverviewHeaderProps {
  locationId: string;
  pendingReviewActions: PendingAction[];
}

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
