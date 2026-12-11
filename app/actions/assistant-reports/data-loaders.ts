// app/actions/assistant-reports/data-loaders.ts
// Report kinds built from the venue's own data with no model: never counted against
// aiReportsPerMonth.
import "server-only";
import { eq } from "drizzle-orm";
import { locations } from "@/lib/db/schema";
import type { ActionContext } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { buildLocalBusinessSchema } from "@/lib/assistant/reports/local-business-schema";
import { buildAudit } from "@/lib/assistant/reports/audit";
import type {
  AuditReportContent,
  CategoryCheckContent,
  SchemaReportContent,
  SearchTermsReportContent,
} from "@/lib/assistant/reports/types";
import { getAuditReportFacts } from "@/app/data/audit-report-facts";
import { getSearchTermsReportSource } from "@/app/data/search-terms-report-source";
import { getCategoryCheckContent } from "@/app/data/category-check-source";
import { LOCATION_DENIED, type LoadedReport } from "./factory";

// English values of action_errors keys, translated by the safe-action wrapper.
const TERMS_FAILED =
  "Google's search terms could not be loaded. Nothing was saved. Please try again in a few minutes.";
const TERMS_NONE =
  "Google has no search terms for your profile in the last three months. Nothing was saved.";

const firstText = (...values: unknown[]): string | null =>
  values.find(
    (value): value is string =>
      typeof value === "string" && value.trim() !== "",
  ) ?? null;

/** Ids of the stored additional categories ([{ categoryId, displayName }] jsonb). */
const categoryIds = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.flatMap((item: unknown) => {
        const id = (item as { categoryId?: unknown } | null)?.categoryId;
        return typeof id === "string" && id.trim() !== "" ? [id.trim()] : [];
      })
    : [];

export async function loadSchemaContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<SchemaReportContent>> {
  const [location] = await ctx.db
    .select({
      locationName: locations.locationName,
      description: locations.description,
      websiteUrl: locations.websiteUrl,
      phone: locations.phone,
      primaryCategoryId: locations.primaryCategoryId,
      additionalCategories: locations.additionalCategories,
      address: locations.address,
      serviceArea: locations.serviceArea,
      latitude: locations.latitude,
      longitude: locations.longitude,
      regularHours: locations.regularHours,
      specialHours: locations.specialHours,
      isLiveOnGoogle: locations.isLiveOnGoogle,
      lastSyncAt: locations.lastSyncAt,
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
  const { additionalCategories, ...row } = location;
  const content = buildLocalBusinessSchema({
    ...row,
    additionalCategoryIds: categoryIds(additionalCategories),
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
  return { content };
}

export async function loadAuditContent(
  _ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<AuditReportContent>> {
  const facts = await getAuditReportFacts(locationId);
  if (facts === null) throw new UserFacingError(LOCATION_DENIED);
  return { content: buildAudit(facts) };
}

// Google's own terms.
export async function loadSearchTermsContent(
  _ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<SearchTermsReportContent>> {
  const source = await getSearchTermsReportSource(locationId);
  if (source === null) throw new UserFacingError(LOCATION_DENIED);
  if (source.status === "ok") return { content: source.content };
  throw new UserFacingError(
    source.status === "failed" ? TERMS_FAILED : TERMS_NONE,
  );
}

export async function loadCategoryCheckContent(
  _ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<CategoryCheckContent>> {
  const content = await getCategoryCheckContent(locationId);
  if (content === null) throw new UserFacingError(LOCATION_DENIED);
  return { content };
}
