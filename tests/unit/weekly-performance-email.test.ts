import { describe, expect, it } from "@jest/globals";
import {
  buildWeeklyPerformanceEmail,
  formatMetricChange,
} from "@/lib/notifications/weekly-performance-email";

describe("formatMetricChange", () => {
  it("formats positive change with + and upward arrow", () => {
    const result = formatMetricChange(120, 100, "en");
    expect(result.text).toBe("+20% ↑");
    expect(result.isPositive).toBe(true);
    expect(result.isNegative).toBe(false);
    expect(result.isNeutral).toBe(false);
  });

  it("formats negative change with - and downward arrow", () => {
    const result = formatMetricChange(75, 100, "en");
    expect(result.text).toBe("-25% ↓");
    expect(result.isPositive).toBe(false);
    expect(result.isNegative).toBe(true);
    expect(result.isNeutral).toBe(false);
  });

  it("returns 'No change' when equal", () => {
    const result = formatMetricChange(50, 50, "en");
    expect(result.text).toBe("No change");
    expect(result.isNeutral).toBe(true);
  });

  it("handles zero previous value safely without divide by zero", () => {
    const resultWithGrowth = formatMetricChange(15, 0, "en");
    expect(resultWithGrowth.text).toBe("+100% ↑");
    expect(resultWithGrowth.isPositive).toBe(true);

    const resultBothZero = formatMetricChange(0, 0, "en");
    expect(resultBothZero.text).toBe("No change");
    expect(resultBothZero.isNeutral).toBe(true);
  });

  it("returns Arabic 'لا تغيير' when equal for Arabic locale", () => {
    const result = formatMetricChange(10, 10, "ar");
    expect(result.text).toBe("لا تغيير");
    expect(result.isNeutral).toBe(true);
  });
});

describe("buildWeeklyPerformanceEmail", () => {
  const baseInput = {
    locationName: "Downtown Branch",
    current: {
      views: 1500,
      calls: 40,
      directions: 120,
      websiteClicks: 300,
    },
    previous: {
      views: 1200,
      calls: 50,
      directions: 120,
      websiteClicks: 200,
    },
    topAction: "Website visits",
    dashboardUrl: "https://app.nnh.ae/dashboard/locations/loc-123/overview",
    locale: "en" as const,
  };

  it("builds English email with correct changes, subject, and dashboard url", () => {
    const result = buildWeeklyPerformanceEmail(baseInput);

    expect(result.subject).toBe("Weekly Performance: Downtown Branch");
    expect(result.html).toContain('dir="ltr"');
    expect(result.html).toContain("+25% ↑"); // views (1500 vs 1200)
    expect(result.html).toContain("-20% ↓"); // calls (40 vs 50)
    expect(result.html).toContain("No change"); // directions (120 vs 120)
    expect(result.html).toContain("+50% ↑"); // websiteClicks (300 vs 200)
    expect(result.html).toContain("Website visits");
    expect(result.html).toContain(
      "https://app.nnh.ae/dashboard/locations/loc-123/overview",
    );

    expect(result.text).toContain("Downtown Branch");
    expect(result.text).toContain("+25% ↑");
    expect(result.text).toContain(
      "https://app.nnh.ae/dashboard/locations/loc-123/overview",
    );
  });

  it("builds Arabic email with RTL direction and Arabic labels", () => {
    const arInput = {
      ...baseInput,
      locationName: "فرع وسط المدينة",
      locale: "ar" as const,
      topAction: "زيارات الموقع",
    };
    const result = buildWeeklyPerformanceEmail(arInput);

    expect(result.subject).toBe("تقرير الأداء الأسبوعي: فرع وسط المدينة");
    expect(result.html).toContain('dir="rtl"');
    expect(result.html).toContain("direction:rtl");
    expect(result.html).toContain("المشاهدات");
    expect(result.html).toContain("المكالمات");
    expect(result.html).toContain("الاتجاهات");
    expect(result.html).toContain("زيارات الموقع");
    expect(result.html).toContain("لا تغيير");
    expect(result.html).toContain("عرض في لوحة التحكم");
    expect(result.text).toContain("فرع وسط المدينة");
  });

  it("handles zero previous values across all metrics without crashing", () => {
    const zeroPreviousInput = {
      ...baseInput,
      current: {
        views: 100,
        calls: 5,
        directions: 0,
        websiteClicks: 20,
      },
      previous: {
        views: 0,
        calls: 0,
        directions: 0,
        websiteClicks: 0,
      },
      topAction: undefined,
    };
    const result = buildWeeklyPerformanceEmail(zeroPreviousInput);

    expect(result.html).toContain("+100% ↑");
    expect(result.html).toContain("No change");
    expect(result.html).not.toContain("NaN");
    expect(result.html).not.toContain("Infinity");
  });
});
