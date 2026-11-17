// lib/inngest/functions/weekly-performance-email.ts
// Inngest CRON function: Sends weekly performance emails every Monday morning

import { eq, and, isNull, isNotNull, ne, or } from "drizzle-orm";
import { getAppUrl } from "@/lib/utils";
import { inngest } from "../client";
import { inngestDb } from "@/lib/db/inngest-db";
import {
  profiles,
  googleAccounts,
  locations,
  notificationSettings,
} from "@/lib/db/schema";
import {
  getPerformanceComparison,
  getDateRange,
} from "@/lib/google/performance-service";
import { buildWeeklyPerformanceEmail } from "@/lib/notifications/weekly-performance-email";
import { sendEmail } from "@/lib/email/send-email";
import { logInfo, logWarn } from "@/lib/logger";

interface EligibleProfile {
  id: string;
  email: string;
  fullName: string | null;
}

export const weeklyPerformanceEmail = inngest.createFunction(
  {
    id: "weekly-performance-email",
    name: "Weekly Performance Email",
    concurrency: {
      limit: 5,
    },
  },
  [
    { cron: "TZ=Asia/Dubai 0 9 * * 1" },
    { event: "app/cron.weekly_performance_email" },
  ],
  async ({ step }) => {
    logInfo("Starting weekly performance email run...");

    const eligibleProfiles = await step.run(
      "get-eligible-profiles",
      async (): Promise<EligibleProfile[]> => {
        const rows = await inngestDb
          .select({
            profileId: profiles.id,
            email: profiles.email,
            fullName: profiles.fullName,
            weeklyReport: notificationSettings.weeklyReport,
          })
          .from(profiles)
          .innerJoin(
            googleAccounts,
            and(
              eq(googleAccounts.profileId, profiles.id),
              eq(googleAccounts.status, "connected"),
              eq(googleAccounts.isDemo, false),
            ),
          )
          .leftJoin(
            notificationSettings,
            eq(notificationSettings.userId, profiles.id),
          )
          .where(
            and(
              isNull(profiles.syncPausedAt),
              isNotNull(profiles.email),
              ne(profiles.email, ""),
              or(
                isNull(notificationSettings.weeklyReport),
                eq(notificationSettings.weeklyReport, true),
              ),
            ),
          );

        // Deduplicate profiles by profile ID
        const profileMap = new Map<string, EligibleProfile>();
        for (const row of rows) {
          if (!profileMap.has(row.profileId)) {
            profileMap.set(row.profileId, {
              id: row.profileId,
              email: row.email,
              fullName: row.fullName,
            });
          }
        }

        return Array.from(profileMap.values());
      },
    );

    if (eligibleProfiles.length === 0) {
      logInfo("No eligible profiles found for weekly performance email.");
      return { totalProfiles: 0, sentEmails: 0 };
    }

    logInfo(
      `Found ${eligibleProfiles.length} eligible profiles for weekly email.`,
    );

    let totalSentEmails = 0;

    for (const profile of eligibleProfiles) {
      const result = await step.run(
        `send-weekly-email-${profile.id}`,
        async () => {
          const userLocations = await inngestDb
            .select({
              id: locations.id,
              locationName: locations.locationName,
            })
            .from(locations)
            .innerJoin(
              googleAccounts,
              and(
                eq(locations.accountId, googleAccounts.id),
                eq(googleAccounts.profileId, profile.id),
                eq(googleAccounts.status, "connected"),
                eq(googleAccounts.isDemo, false),
              ),
            )
            .where(eq(locations.isLiveOnGoogle, true));

          if (userLocations.length === 0) {
            return { sent: 0, skipped: 0 };
          }

          const baseUrl = getAppUrl();

          let sent = 0;
          let skipped = 0;

          for (const loc of userLocations) {
            const currentRange = getDateRange("7d");
            const previousEnd = new Date(currentRange.start.getTime() - 1);
            const previousStart = new Date(
              previousEnd.getTime() - 7 * 24 * 60 * 60 * 1000,
            );

            const comparisonResult = await getPerformanceComparison(
              loc.id,
              currentRange.start,
              currentRange.end,
              previousStart,
              previousEnd,
            );

            if (!comparisonResult.success || !comparisonResult.data) {
              skipped++;
              continue;
            }

            const current = comparisonResult.data.currentPeriod;
            const previous = comparisonResult.data.previousPeriod;

            const currentViews = current.views.total ?? 0;
            const prevViews = previous.views.total ?? 0;
            const currentCalls = current.actions.calls ?? 0;
            const prevCalls = previous.actions.calls ?? 0;
            const currentDirections = current.actions.directions ?? 0;
            const prevDirections = previous.actions.directions ?? 0;
            const currentWebsite = current.actions.website ?? 0;
            const prevWebsite = previous.actions.website ?? 0;

            const hasData =
              currentViews > 0 ||
              prevViews > 0 ||
              currentCalls > 0 ||
              prevCalls > 0 ||
              currentDirections > 0 ||
              prevDirections > 0 ||
              currentWebsite > 0 ||
              prevWebsite > 0;

            if (!hasData) {
              skipped++;
              continue;
            }

            const isArabic = /[\u0600-\u06FF]/.test(loc.locationName);
            const locale: "en" | "ar" = isArabic ? "ar" : "en";

            let topAction: string | undefined;
            const actionCandidates = [
              {
                name: isArabic ? "الاتجاهات" : "Directions",
                count: currentDirections,
              },
              {
                name: isArabic ? "المكالمات" : "Calls",
                count: currentCalls,
              },
              {
                name: isArabic ? "زيارات الموقع" : "Website clicks",
                count: currentWebsite,
              },
            ];
            actionCandidates.sort((a, b) => b.count - a.count);
            if (actionCandidates[0].count > 0) {
              topAction = actionCandidates[0].name;
            }

            const dashboardUrl = `${baseUrl}/dashboard/locations/${loc.id}/overview`;

            const email = buildWeeklyPerformanceEmail({
              locationName: loc.locationName,
              current: {
                views: currentViews,
                calls: currentCalls,
                directions: currentDirections,
                websiteClicks: currentWebsite,
              },
              previous: {
                views: prevViews,
                calls: prevCalls,
                directions: prevDirections,
                websiteClicks: prevWebsite,
              },
              topAction,
              dashboardUrl,
              locale,
            });

            const emailResult = await sendEmail({
              to: profile.email,
              subject: email.subject,
              html: email.html,
            });

            if (emailResult.success) {
              sent++;
            } else {
              logWarn(
                `Failed to send weekly performance email for location ${loc.id} to ${profile.email}`,
              );
            }
          }

          return { sent, skipped };
        },
      );

      totalSentEmails += result.sent;
    }

    logInfo(
      `Weekly performance email completed. Sent ${totalSentEmails} emails.`,
    );

    return {
      totalProfiles: eligibleProfiles.length,
      sentEmails: totalSentEmails,
    };
  },
);
