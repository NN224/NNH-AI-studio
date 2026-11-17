// lib/google/demo-responses.ts
// What Google would answer for the demo account (google_accounts.is_demo). Its stored token is
// DEMO_ACCESS_TOKEN; googleFetch (lib/google/google-fetch.ts) answers requests carrying it here
// instead of calling Google, so writes "succeed" and the callers store the result as usual.
import { randomUUID } from "node:crypto";
import { demoAttributeMetadata } from "./demo-attributes";
import {
  demoDays,
  demoMetricValue,
  demoSearchKeywords,
  demoSlugOf,
} from "./demo-performance";
import type { GoogleMetricType } from "./types/performance";

/** Stored as the demo account's access and refresh token; never sent to Google. */
export const DEMO_ACCESS_TOKEN = "nnh-demo-token-not-a-google-token";

export function isDemoAccessToken(token: string | null | undefined): boolean {
  return token === DEMO_ACCESS_TOKEN;
}

/** True when a request's Authorization header carries the demo token. */
export function isDemoRequest(init: RequestInit | undefined): boolean {
  const headers = new Headers(init?.headers);
  return headers.get("authorization") === `Bearer ${DEMO_ACCESS_TOKEN}`;
}

const demoId = (): string =>
  `demo-${randomUUID().replace(/-/g, "").slice(0, 12)}`;

function parseBody(body: unknown): Record<string, unknown> {
  if (typeof body !== "string" || body === "") return {};
  try {
    const parsed: unknown = JSON.parse(body);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** "https://host/v4/accounts/1/locations/2/localPosts" -> "accounts/1/locations/2/localPosts". */
function resourcePath(url: URL): string {
  return url.pathname.replace(/^\/(upload\/)?v\d+\//, "");
}

function googleDate(url: URL, prefix: string): string {
  const part = (key: string): string =>
    (url.searchParams.get(`${prefix}.${key}`) ?? "1").padStart(2, "0");
  return `${url.searchParams.get(`${prefix}.year`) ?? "1970"}-${part("month")}-${part("day")}`;
}

function performanceSeries(url: URL, path: string): unknown {
  const slug = demoSlugOf(
    path.replace(/:fetchMultiDailyMetricsTimeSeries$/, ""),
  );
  const days = demoDays(
    googleDate(url, "dailyRange.start_date"),
    googleDate(url, "dailyRange.end_date"),
  );
  const metrics = url.searchParams.getAll("dailyMetrics") as GoogleMetricType[];
  return {
    multiDailyMetricTimeSeries: [
      {
        dailyMetricTimeSeries: metrics.map((metric) => ({
          dailyMetric: metric,
          timeSeries: {
            datedValues: days.map((date) => {
              const [year, month, day] = date.split("-").map(Number);
              return {
                date: { year, month, day },
                value: String(demoMetricValue(slug, metric, date)),
              };
            }),
          },
        })),
      },
    ],
  };
}

function demoGet(url: URL, path: string): unknown {
  if (path.endsWith(":fetchMultiDailyMetricsTimeSeries")) {
    return performanceSeries(url, path);
  }
  if (path.endsWith("/searchkeywords/impressions/monthly")) {
    return demoSearchKeywords(
      demoSlugOf(path.replace(/\/searchkeywords.*$/, "")),
      `${url.searchParams.get("monthlyRange.startMonth.year") ?? ""}-${url.searchParams.get("monthlyRange.startMonth.month") ?? ""}`,
    );
  }
  if (path === "attributes") {
    return {
      attributeMetadata: demoAttributeMetadata(
        url.searchParams.get("categoryName") ?? "",
      ),
    };
  }
  return {};
}

function demoWrite(
  path: string,
  method: string,
  body: Record<string, unknown>,
): unknown {
  const now = new Date().toISOString();
  if (path.endsWith("/reply")) {
    return method === "PUT"
      ? { comment: body.comment ?? "", updateTime: now }
      : {};
  }
  if (method === "DELETE") return {};
  if (path.endsWith("/localPosts") && method === "POST") {
    const name = `${path}/${demoId()}`;
    return {
      ...body,
      name,
      state: "LIVE",
      createTime: now,
      updateTime: now,
      searchUrl: `https://www.google.com/search?q=${encodeURIComponent(name)}`,
    };
  }
  if (path.endsWith("/media:startUpload"))
    return { resourceName: `demo-upload-${demoId()}` };
  if (path.endsWith("/media") && method === "POST") {
    // No googleUrl: callers treat the photo as still processing on Google.
    return {
      name: `${path}/${demoId()}`,
      mediaFormat: body.mediaFormat ?? "PHOTO",
      locationAssociation: body.locationAssociation ?? {
        category: "ADDITIONAL",
      },
      createTime: now,
    };
  }
  if (path.includes("/localPosts/"))
    return { ...body, name: path, updateTime: now };
  if (path.endsWith("/attributes")) return body;
  if (/^locations\/[^/]+$/.test(path)) return { name: path, ...body };
  return {};
}

/**
 * The response body Google would send for a demo request. Pure apart from the random
 * ids of created posts and media.
 */
export function demoGoogleResponse(
  url: string,
  method: string,
  body?: unknown,
): unknown {
  const parsed = new URL(url);
  const path = resourcePath(parsed);
  const verb = method.toUpperCase();
  return verb === "GET"
    ? demoGet(parsed, path)
    : demoWrite(path, verb, parseBody(body));
}
