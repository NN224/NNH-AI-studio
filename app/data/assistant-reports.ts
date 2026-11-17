import { cache } from "react";
import { and, desc, eq, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { assistantReports, googleAccounts, locations } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import { isValidUUID } from "@/lib/utils/validation";
import {
  isReportKind,
  parseReportBody,
  type ReportBody,
  type ReportKind,
  type ReviewAnalysisContent,
} from "@/lib/assistant/reports/types";

export interface AssistantReportSummary {
  id: string;
  kind: ReportKind;
  title: string;
  /** ISO time, so it crosses into client components unchanged. */
  createdAt: string;
}

export type AssistantReportDetail = AssistantReportSummary & {
  body: ReportBody;
};

const MAX_LISTED = 50;

async function currentUserId(): Promise<string | null> {
  const { userId, isAuthenticated } = await getCachedAuth();
  if (isAuthenticated !== true || (userId ?? "").trim() === "") return null;
  return userId as string;
}

// Owned twice over: written by this user, for a location of an account this user owns.
const ownedBy = (userId: string, locationId: string): SQL | undefined =>
  and(
    eq(assistantReports.locationId, locationId),
    eq(assistantReports.userId, userId),
    eq(googleAccounts.profileId, userId),
    eq(assistantReports.status, "ready"),
  );

/** The signed-in user's ready reports for a location, newest first; empty otherwise. */
export const getAssistantReports = cache(
  async (locationId: string): Promise<AssistantReportSummary[]> => {
    if (!isValidUUID(locationId)) return [];
    const userId = await currentUserId();
    if (userId === null) return [];

    const rows = await db
      .select({
        id: assistantReports.id,
        kind: assistantReports.kind,
        title: assistantReports.title,
        createdAt: assistantReports.createdAt,
      })
      .from(assistantReports)
      .innerJoin(locations, eq(assistantReports.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(ownedBy(userId, locationId))
      .orderBy(desc(assistantReports.createdAt))
      .limit(MAX_LISTED);

    return rows.flatMap((row) =>
      isReportKind(row.kind)
        ? [{ ...row, kind: row.kind, createdAt: row.createdAt.toISOString() }]
        : [],
    );
  },
);

/** One report of this location, or null when it is not the user's or its content is unreadable. */
export const getAssistantReport = cache(
  async (
    locationId: string,
    reportId: string,
  ): Promise<AssistantReportDetail | null> => {
    if (!isValidUUID(locationId) || !isValidUUID(reportId)) return null;
    const userId = await currentUserId();
    if (userId === null) return null;

    const [row] = await db
      .select({
        id: assistantReports.id,
        kind: assistantReports.kind,
        title: assistantReports.title,
        content: assistantReports.content,
        createdAt: assistantReports.createdAt,
      })
      .from(assistantReports)
      .innerJoin(locations, eq(assistantReports.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(ownedBy(userId, locationId), eq(assistantReports.id, reportId)),
      )
      .limit(1);

    if (row === undefined) return null;
    const body = parseReportBody(row.kind, row.content);
    if (body === null) return null;
    return {
      id: row.id,
      kind: body.kind,
      title: row.title,
      createdAt: row.createdAt.toISOString(),
      body,
    };
  },
);

/** The newest readable review analysis of this location by this user (server actions pass ctx.user.id). */
export async function getLatestReviewAnalysis(
  userId: string,
  locationId: string,
): Promise<ReviewAnalysisContent | null> {
  const [row] = await db
    .select({ content: assistantReports.content })
    .from(assistantReports)
    .innerJoin(locations, eq(assistantReports.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        ownedBy(userId, locationId),
        eq(assistantReports.kind, "review_analysis"),
      ),
    )
    .orderBy(desc(assistantReports.createdAt))
    .limit(1);
  if (row === undefined) return null;
  const body = parseReportBody("review_analysis", row.content);
  return body?.kind === "review_analysis" ? body.content : null;
}
