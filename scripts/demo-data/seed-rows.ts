// scripts/demo-data/seed-rows.ts
// Rows the demo seed writes, shaped like sync-locations, sync-reviews, sync-posts and the
// performance cache leave them. Pure: the seed script does the I/O.
import type {
  LocationAttribute,
  locationPerformanceCache,
  locations,
  posts,
  reviews,
} from "@/lib/db/schema";
import { demoDays, demoMetricValue } from "@/lib/google/demo-performance";
import type { ProcessedDailyMetric } from "@/lib/google/types/performance";
import type { DemoReview } from "./build-reviews";
import type { PostFixture, VenueFixture } from "./types";

export const DEMO_GOOGLE_ACCOUNT_ID = "demo-nnh-venues";
const DAY_MS = 86_400_000;

export const googleLocationIdOf = (v: VenueFixture): string =>
  `locations/demo-${v.slug}`;
const resourceOf = (v: VenueFixture): string =>
  `accounts/${DEMO_GOOGLE_ACCOUNT_ID}/locations/demo-${v.slug}`;
const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

function socialAttributes(v: VenueFixture): LocationAttribute[] {
  return Object.entries(v.socials).map(([platform, uri]) => ({
    name: `attributes/url_${platform}`,
    valueType: "URL" as const,
    uriValues: [{ uri }],
  }));
}

export function locationRow(
  v: VenueFixture,
  accountId: string,
  now: Date,
  totals: { averageRating: string; totalReviewCount: number },
): typeof locations.$inferInsert {
  return {
    accountId,
    googleLocationId: googleLocationIdOf(v),
    locationName: v.name,
    address: {
      addressLines: [...v.addressLines],
      locality: "Dubai",
      administrativeArea: "Dubai",
      regionCode: "AE",
    },
    primaryCategory: v.primaryCategory.displayName,
    primaryCategoryId: v.primaryCategory.id,
    additionalCategories: v.additionalCategories.map((c) => ({
      displayName: c.displayName,
      categoryId: c.id,
    })),
    latitude: v.latitude.toString(),
    longitude: v.longitude.toString(),
    phone: v.phone,
    websiteUrl: v.website,
    regularHours: { periods: [...v.hours] },
    description: v.description,
    socialProfiles: { ...v.socials },
    attributes: [...v.attributes, ...socialAttributes(v)],
    attributesSyncedAt: now,
    metadata: {
      hasVoiceOfMerchant: true,
      mapsUri: `https://www.google.com/maps/search/?api=1&query=${v.latitude},${v.longitude}`,
      // Not a Google link: the venue sites are on a domain the owner controls.
      newReviewUri: `${v.website}/review`,
      lastFullReviewSyncAt: now.toISOString(),
    },
    averageRating: totals.averageRating,
    totalReviewCount: totals.totalReviewCount,
    isSyncing: false,
    // Two hours ago: the Sync buttons are past their cooldown when filming starts.
    lastSyncAt: new Date(now.getTime() - 2 * 3_600_000),
    lastSyncStatus: "success",
    isLiveOnGoogle: true,
    lastSeenOnGoogleAt: now,
    autonomousEnabled: false,
  };
}

export function reviewRows(
  v: VenueFixture,
  locationId: string,
  list: readonly DemoReview[],
): Array<typeof reviews.$inferInsert> {
  return list.map((r) => ({
    locationId,
    googleReviewId: `demo-${v.slug}-${r.index}`,
    googleReviewName: `${resourceOf(v)}/reviews/demo-${v.slug}-${r.index}`,
    reviewerName: r.reviewerName,
    reviewerPhotoUrl: null,
    starRating: r.starRating,
    comment: r.comment,
    reply: r.reply,
    isReplied: r.isReplied,
    reviewDate: r.reviewDate,
    createdAt: new Date(r.reviewDate.getTime() + 2 * 60_000),
    sentimentAnalysis: r.sentimentAnalysis as unknown as Record<
      string,
      unknown
    >,
    issueCategories: r.issueCategories,
    priority: r.priority,
    analyzedAt: r.analyzedAt,
  }));
}

function postEvent(
  p: PostFixture,
  publishedAt: Date,
): (typeof posts.$inferInsert)["event"] {
  if (p.event === undefined) return null;
  const at = (days: number): string =>
    isoDay(new Date(publishedAt.getTime() + days * DAY_MS));
  return {
    title: p.event.title,
    schedule: {
      startDate: at(p.event.startOffsetDays),
      endDate: at(p.event.endOffsetDays),
      ...(p.event.startTime === undefined
        ? {}
        : { startTime: p.event.startTime }),
      ...(p.event.endTime === undefined ? {} : { endTime: p.event.endTime }),
    },
  };
}

export function postRows(
  v: VenueFixture,
  locationId: string,
  now: Date,
  galleryUrls: ReadonlyMap<number, string>,
): Array<typeof posts.$inferInsert> {
  return v.posts.map((p, i) => {
    const publishedAt = new Date(now.getTime() - p.daysAgo * DAY_MS);
    const photo = p.photo === undefined ? undefined : galleryUrls.get(p.photo);
    const name = `${resourceOf(v)}/localPosts/demo-${v.slug}-${i + 1}`;
    return {
      locationId,
      googlePostId: name,
      summary: p.summary,
      topicType: p.topicType,
      callToAction:
        p.cta === undefined
          ? null
          : {
              actionType: p.cta.actionType,
              ...(p.cta.path === undefined
                ? {}
                : { url: `${v.website}${p.cta.path}` }),
            },
      event: postEvent(p, publishedAt),
      offer: p.offer ?? null,
      mediaItems:
        photo === undefined ? [] : [{ googleUrl: photo, mediaFormat: "PHOTO" }],
      state: "LIVE",
      searchUrl: `https://www.google.com/search?q=${encodeURIComponent(v.name)}`,
      publishedAt,
      createdAt: publishedAt,
      updatedAt: publishedAt,
    };
  });
}

function dailyMetric(slug: string, date: string): ProcessedDailyMetric {
  const m = (metric: Parameters<typeof demoMetricValue>[1]): number =>
    demoMetricValue(slug, metric, date);
  const views = {
    maps_desktop: m("BUSINESS_IMPRESSIONS_DESKTOP_MAPS"),
    maps_mobile: m("BUSINESS_IMPRESSIONS_MOBILE_MAPS"),
    search_desktop: m("BUSINESS_IMPRESSIONS_DESKTOP_SEARCH"),
    search_mobile: m("BUSINESS_IMPRESSIONS_MOBILE_SEARCH"),
  };
  const actions = {
    calls: m("CALL_CLICKS"),
    website: m("WEBSITE_CLICKS"),
    directions: m("BUSINESS_DIRECTION_REQUESTS"),
    bookings: m("BUSINESS_BOOKINGS"),
  };
  return {
    date,
    views: { ...views, total: Object.values(views).reduce((s, n) => s + n, 0) },
    actions: {
      ...actions,
      total: Object.values(actions).reduce((s, n) => s + n, 0),
    },
  };
}

/** 90 days of numbers for the locations list cards, ending two days ago like Google's data. */
export function performanceCacheRow(
  v: VenueFixture,
  locationId: string,
  now: Date,
): typeof locationPerformanceCache.$inferInsert {
  const end = new Date(
    `${isoDay(new Date(now.getTime() - 2 * DAY_MS))}T00:00:00.000Z`,
  );
  const start = new Date(end.getTime() - 89 * DAY_MS);
  const dailyBreakdown = demoDays(isoDay(start), isoDay(end)).map((d) =>
    dailyMetric(v.slug, d),
  );
  const sum = (
    pick: (d: ProcessedDailyMetric) => Record<string, number>,
  ): Record<string, number> =>
    dailyBreakdown.reduce<Record<string, number>>((acc, d) => {
      const part = pick(d);
      return Object.fromEntries(
        Object.keys(part).map((k) => [k, (acc[k] ?? 0) + part[k]]),
      );
    }, {});
  const views = sum((d) => ({ ...d.views }));
  const actions = sum((d) => ({ ...d.actions }));
  return {
    locationId,
    periodStart: start,
    periodEnd: end,
    metrics: { views, actions, dailyBreakdown },
    totalViews: views.total,
    totalActions: actions.total,
    source: "google_api",
    fetchedAt: now,
    expiresAt: now,
  };
}

export const mediaGoogleId = (v: VenueFixture, key: string): string =>
  `${resourceOf(v)}/media/demo-${v.slug}-${key}`;
