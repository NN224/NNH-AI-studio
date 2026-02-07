import { getTranslations } from "next-intl/server";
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
 * Renders a pending approvals banner when there are review actions requiring approval.
 * When there are no pending actions, shows a subtle "All caught up" line so layout doesn't jump.
 *
 * @param props - OverviewHeaderProps
 * @param props.locationId - UUID of the location for routing/context
 * @param props.pendingReviewActions - Array of pending review actions to display
 * @returns PendingApprovalsBanner when there are pending actions, or "All caught up" when none
 * @example
 * <OverviewHeader
 *   locationId={location.id}
 *   pendingReviewActions={pendingReviewActions}
 * />
 */
export async function OverviewHeader({
  locationId,
  pendingReviewActions,
}: OverviewHeaderProps): Promise<React.JSX.Element> {
  const t = await getTranslations("overview_page");

  if (pendingReviewActions.length > 0) {
    return (
      <PendingApprovalsBanner
        locationId={locationId}
        type="reviews"
        pendingActions={pendingReviewActions}
        className="shrink-0"
      />
    );
  }

  return (
    <p className="text-xs text-muted-foreground py-1 px-2" aria-live="polite">
      {t("all_caught_up")}
    </p>
  );
}
