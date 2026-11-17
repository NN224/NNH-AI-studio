// app/data/action-plan-source.ts
// Data Access Layer for the "90-day action plan" report: fresh audit facts (the audit report's
// own loader), the newest saved review analysis and the venue's business type. A missing or
// unreadable review analysis only leaves the guest themes out.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { businessDna } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import type { AuditInput } from "@/lib/assistant/reports/audit";
import type { ReviewAnalysisContent } from "@/lib/assistant/reports/types";
import { getAuditReportFacts } from "@/app/data/audit-report-facts";
import { getLatestReviewAnalysis } from "@/app/data/assistant-reports";
import { getLocation } from "@/app/data/locations";

interface ActionPlanSourceData {
  facts: AuditInput;
  analysis: ReviewAnalysisContent | null;
  /** Business DNA's type, else the main Google category. */
  businessType: string | null;
}

function warn(source: string, locationId: string) {
  return (error: unknown): null => {
    logger.warn({
      action: "actionPlanSource",
      source,
      locationId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  };
}

async function dnaBusinessType(locationId: string): Promise<string | null> {
  const [dna] = await db
    .select({ businessType: businessDna.businessType })
    .from(businessDna)
    .where(eq(businessDna.locationId, locationId))
    .limit(1);
  return dna?.businessType ?? null;
}

/** Null when the location is not the signed-in user's. */
export async function getActionPlanSource(
  userId: string,
  locationId: string,
): Promise<ActionPlanSourceData | null> {
  const [facts, location, analysis, dnaType] = await Promise.all([
    getAuditReportFacts(locationId),
    getLocation(locationId),
    getLatestReviewAnalysis(userId, locationId).catch(
      warn("review_analysis", locationId),
    ),
    dnaBusinessType(locationId).catch(warn("business_dna", locationId)),
  ]);
  if (facts === null || location === null) return null;
  const type = [dnaType, location.primaryCategory].find(
    (value): value is string =>
      typeof value === "string" && value.trim() !== "",
  );
  return { facts, analysis, businessType: type ?? null };
}
