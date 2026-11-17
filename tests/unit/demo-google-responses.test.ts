import { describe, expect, it } from "@jest/globals";
import {
  DEMO_ACCESS_TOKEN,
  demoGoogleResponse,
  isDemoAccessToken,
} from "@/lib/google/demo-responses";

const V4 =
  "https://mybusiness.googleapis.com/v4/accounts/demo-1/locations/demo-velora";
const V1 =
  "https://mybusinessbusinessinformation.googleapis.com/v1/locations/demo-velora";
const PERF =
  "https://businessprofileperformance.googleapis.com/v1/locations/demo-velora:fetchMultiDailyMetricsTimeSeries";

function perfUrl(start: string, end: string): string {
  const [sy, sm, sd] = start.split("-");
  const [ey, em, ed] = end.split("-");
  const url = new URL(PERF);
  url.searchParams.set("dailyRange.start_date.year", sy);
  url.searchParams.set("dailyRange.start_date.month", String(Number(sm)));
  url.searchParams.set("dailyRange.start_date.day", String(Number(sd)));
  url.searchParams.set("dailyRange.end_date.year", ey);
  url.searchParams.set("dailyRange.end_date.month", String(Number(em)));
  url.searchParams.set("dailyRange.end_date.day", String(Number(ed)));
  url.searchParams.append("dailyMetrics", "BUSINESS_IMPRESSIONS_MOBILE_MAPS");
  url.searchParams.append("dailyMetrics", "CALL_CLICKS");
  return url.toString();
}

type Series = {
  multiDailyMetricTimeSeries: Array<{
    dailyMetricTimeSeries: Array<{
      dailyMetric: string;
      timeSeries: { datedValues: Array<{ value?: string }> };
    }>;
  }>;
};

describe("isDemoAccessToken", () => {
  it("is true only for the sentinel", () => {
    expect(isDemoAccessToken(DEMO_ACCESS_TOKEN)).toBe(true);
    expect(isDemoAccessToken("ya29.real-token")).toBe(false);
    expect(isDemoAccessToken("")).toBe(false);
    expect(isDemoAccessToken(null)).toBe(false);
  });
});

describe("demoGoogleResponse", () => {
  it("answers a review reply PUT with the comment and an update time", () => {
    const res = demoGoogleResponse(
      `${V4}/reviews/r1/reply`,
      "PUT",
      JSON.stringify({ comment: "Thank you!" }),
    ) as { comment: string; updateTime: string };
    expect(res.comment).toBe("Thank you!");
    expect(Number.isNaN(Date.parse(res.updateTime))).toBe(false);
  });

  it("answers a review reply DELETE with an empty object", () => {
    expect(demoGoogleResponse(`${V4}/reviews/r1/reply`, "DELETE")).toEqual({});
  });

  it("echoes a created local post as live with a demo name", () => {
    const body = {
      summary: "Ladies night",
      topicType: "STANDARD",
      languageCode: "en",
    };
    const res = demoGoogleResponse(
      `${V4}/localPosts`,
      "POST",
      JSON.stringify(body),
    ) as Record<string, string>;
    expect(res.summary).toBe("Ladies night");
    expect(res.state).toBe("LIVE");
    expect(res.name).toMatch(/\/localPosts\/demo-[a-z0-9]+$/);
    expect(res.name.startsWith("accounts/demo-1/locations/demo-velora/")).toBe(
      true,
    );
    expect(Number.isNaN(Date.parse(res.createTime))).toBe(false);
    expect(res.updateTime).toBe(res.createTime);
    expect(res.searchUrl).toMatch(/^https:\/\//);
  });

  it("echoes a location PATCH with the location name", () => {
    const res = demoGoogleResponse(
      `${V1}?updateMask=profile.description`,
      "PATCH",
      JSON.stringify({ profile: { description: "New text" } }),
    );
    expect(res).toEqual({
      name: "locations/demo-velora",
      profile: { description: "New text" },
    });
  });

  it("echoes an attributes PATCH", () => {
    const body = {
      name: "locations/demo-velora/attributes",
      attributes: [
        { name: "attributes/wi_fi", valueType: "ENUM", values: ["free_wi_fi"] },
      ],
    };
    expect(
      demoGoogleResponse(
        `${V1}/attributes?attributeMask=attributes/wi_fi`,
        "PATCH",
        JSON.stringify(body),
      ),
    ).toEqual(body);
  });

  it("starts a media upload and creates a media item without a URL yet", () => {
    const start = demoGoogleResponse(
      `${V4}/media:startUpload`,
      "POST",
      "{}",
    ) as {
      resourceName: string;
    };
    expect(start.resourceName).toMatch(/^demo-upload-/);
    const item = demoGoogleResponse(
      `${V4}/media`,
      "POST",
      JSON.stringify({
        mediaFormat: "PHOTO",
        locationAssociation: { category: "INTERIOR" },
      }),
    ) as {
      name: string;
      locationAssociation: { category: string };
      googleUrl?: string;
    };
    expect(item.name).toMatch(/\/media\/demo-/);
    expect(item.locationAssociation.category).toBe("INTERIOR");
    expect(item.googleUrl).toBeUndefined();
  });

  it("answers an unknown GET with an empty object", () => {
    expect(demoGoogleResponse(`${V4}/reviews?pageSize=50`, "GET")).toEqual({});
    expect(
      demoGoogleResponse(`${V1}/attributes:getGoogleUpdated`, "GET"),
    ).toEqual({});
  });

  it("serves category attribute metadata for a demo category", () => {
    const res = demoGoogleResponse(
      "https://mybusinessbusinessinformation.googleapis.com/v1/attributes?categoryName=categories/gcid:night_club&regionCode=AE&languageCode=en",
      "GET",
    ) as { attributeMetadata: Array<{ parent: string; displayName: string }> };
    expect(res.attributeMetadata.length).toBeGreaterThan(3);
    expect(res.attributeMetadata[0].parent).toMatch(/^attributes\//);
  });

  it("returns one value per day for each requested metric, stable between calls", () => {
    const url = perfUrl("2026-10-01", "2026-10-28");
    const a = demoGoogleResponse(url, "GET") as Series;
    const b = demoGoogleResponse(url, "GET") as Series;
    const series = a.multiDailyMetricTimeSeries[0].dailyMetricTimeSeries;
    expect(series.map((s) => s.dailyMetric)).toEqual([
      "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
      "CALL_CLICKS",
    ]);
    expect(series[0].timeSeries.datedValues).toHaveLength(28);
    expect(a).toEqual(b);
  });

  it("keeps day-to-day changes small and gives the nightclub busier weekends", () => {
    const series = (
      demoGoogleResponse(perfUrl("2026-09-07", "2026-10-25"), "GET") as Series
    ).multiDailyMetricTimeSeries[0].dailyMetricTimeSeries[0].timeSeries.datedValues.map(
      (v) => Number(v.value),
    );
    expect(series.every((v) => v > 0)).toBe(true);
    // 2026-09-07 is a Monday: index 4 is Friday, index 0 Monday.
    const weekly = (offset: number): number =>
      [0, 7, 14, 21, 28, 35, 42].reduce((s, w) => s + series[w + offset], 0);
    expect(weekly(4)).toBeGreaterThan(weekly(0));
    const max = Math.max(...series);
    const min = Math.min(...series);
    expect(max / min).toBeLessThan(4);
  });
});
