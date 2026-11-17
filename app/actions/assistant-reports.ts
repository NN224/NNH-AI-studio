"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { assistantReports, locations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { buildLocalBusinessSchema } from "@/lib/assistant/reports/local-business-schema";
import type { SchemaReportContent } from "@/lib/assistant/reports/types";

const LOCATION_DENIED =
  "Location not found or you don't have permission to modify it.";

const firstText = (...values: unknown[]): string | null =>
  values.find(
    (value): value is string =>
      typeof value === "string" && value.trim() !== "",
  ) ?? null;

export const createSchemaReportAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async ({ locationId }, ctx): Promise<{ id: string }> => {
    // Also refuses a profile not live on Google (action_errors.not_live_on_google).
    if ((await ctx.helpers.verifyLocationOwnership(locationId)) !== true) {
      throw new UserFacingError(LOCATION_DENIED);
    }

    const [location] = await ctx.db
      .select({
        locationName: locations.locationName,
        description: locations.description,
        websiteUrl: locations.websiteUrl,
        phone: locations.phone,
        primaryCategoryId: locations.primaryCategoryId,
        address: locations.address,
        latitude: locations.latitude,
        longitude: locations.longitude,
        regularHours: locations.regularHours,
        coverUrl: locations.coverUrl,
        logoUrl: locations.logoUrl,
        supabaseCoverUrl: locations.supabaseCoverUrl,
        supabaseLogoUrl: locations.supabaseLogoUrl,
        socialProfiles: locations.socialProfiles,
        metadata: locations.metadata,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);
    if (location === undefined) throw new UserFacingError(LOCATION_DENIED);

    const meta = (location.metadata ?? {}) as {
      coverUrl?: unknown;
      logoUrl?: unknown;
    };
    const content: SchemaReportContent = buildLocalBusinessSchema({
      ...location,
      coverUrl: firstText(
        location.supabaseCoverUrl,
        location.coverUrl,
        meta.coverUrl,
      ),
      logoUrl: firstText(
        location.supabaseLogoUrl,
        location.logoUrl,
        meta.logoUrl,
      ),
    });

    const locale = await getLocale();
    const t = await getTranslations({ locale, namespace: "assistant_reports" });
    const [report] = await ctx.db
      .insert(assistantReports)
      .values({
        userId: ctx.user.id,
        locationId,
        kind: "schema",
        title: t("schema_title"),
        locale,
        status: "ready",
        content,
      })
      .returning({ id: assistantReports.id });

    revalidatePath(`/dashboard/locations/${locationId}/assistant`);
    return { id: report.id };
  },
);

export const deleteReportAction = createSafeAction(
  z.object({ reportId: z.string().uuid() }),
  async ({ reportId }, ctx): Promise<{ id: string }> => {
    const [report] = await ctx.db
      .select({ locationId: assistantReports.locationId })
      .from(assistantReports)
      .where(
        and(
          eq(assistantReports.id, reportId),
          eq(assistantReports.userId, ctx.user.id),
        ),
      )
      .limit(1);
    if (report === undefined) throw new UserFacingError("Report not found");

    // Deleting must work even when Google no longer reports the profile live.
    const owns = await ctx.helpers.verifyLocationOwnership(report.locationId, {
      allowNotLive: true,
    });
    if (!owns) throw new UserFacingError("Report not found");

    await ctx.db
      .delete(assistantReports)
      .where(
        and(
          eq(assistantReports.id, reportId),
          eq(assistantReports.userId, ctx.user.id),
        ),
      );

    revalidatePath(`/dashboard/locations/${report.locationId}/assistant`);
    return { id: reportId };
  },
);
