import { UserFacingError } from "@/lib/errors";

/** Plans the owner can grant by hand (Agency deals are invoiced outside Stripe). */
export type ManualPlan = "pro" | "agency";

interface GrantRequest {
  plan: ManualPlan;
  locations?: number;
  /** Last day of the grant, YYYY-MM-DD (UTC). */
  until: string;
}

interface NormalizedGrant {
  plan: ManualPlan;
  paidLocations: number;
  until: Date;
}

const MAX_YEARS_AHEAD = 3;

function parseUntil(until: string, now: Date): Date {
  const end = new Date(`${until}T23:59:59.999Z`);
  // The round trip rejects impossible days such as 2027-02-30.
  if (Number.isNaN(end.getTime()) || end.toISOString().slice(0, 10) !== until) {
    throw new UserFacingError("Choose a valid end date.");
  }
  if (until <= now.toISOString().slice(0, 10)) {
    throw new UserFacingError("The end date must be after today.");
  }
  const latest = new Date(now);
  latest.setUTCFullYear(latest.getUTCFullYear() + MAX_YEARS_AHEAD);
  if (end > latest) {
    throw new UserFacingError(
      "The end date can be at most 3 years from today.",
    );
  }
  return end;
}

/**
 * Validate a grant against today and store-ready values: Pro keeps its
 * location count, Agency is unlimited and stores 0 (see getMaxLocations).
 */
export function normalizeGrant(
  request: GrantRequest,
  now: Date,
): NormalizedGrant {
  const until = parseUntil(request.until, now);
  if (request.plan === "agency") {
    return { plan: "agency", paidLocations: 0, until };
  }
  const locations = request.locations;
  if (
    locations === undefined ||
    !Number.isInteger(locations) ||
    locations < 1 ||
    locations > 1000
  ) {
    throw new UserFacingError(
      "Pro needs a number of locations from 1 to 1000.",
    );
  }
  return { plan: "pro", paidLocations: locations, until };
}

export function isManualPlanExpired(
  manualPlanUntil: Date | null,
  now: Date,
): boolean {
  return manualPlanUntil !== null && manualPlanUntil <= now;
}
