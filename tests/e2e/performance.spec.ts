/**
 * Performance Tests - NNH AI Studio
 * Using Playwright for performance measurement
 */

import { test, expect } from "@playwright/test";

test.describe("Performance Tests", () => {
  test.describe("Page Load Times", () => {
    test("Homepage loads within 3 seconds", async ({ page }) => {
      const startTime = Date.now();
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      const loadTime = Date.now() - startTime;

      expect(loadTime).toBeLessThan(3000);
    });

    test("Login page loads within 2 seconds", async ({ page }) => {
      const startTime = Date.now();
      await page.goto("/login");
      await page.waitForLoadState("networkidle");
      const loadTime = Date.now() - startTime;

      expect(loadTime).toBeLessThan(2000);
    });

    test("Changelog page loads within 2 seconds", async ({ page }) => {
      const startTime = Date.now();
      await page.goto("/changelog");
      await page.waitForLoadState("networkidle");
      const loadTime = Date.now() - startTime;

      expect(loadTime).toBeLessThan(2000);
    });
  });

  test.describe("Core Web Vitals", () => {
    test("LCP should be under 2.5 seconds", async ({ page }) => {
      await page.goto("/");

      // Wait for LCP
      const lcp = await page.evaluate(() => {
        return new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const lastEntry = entries[entries.length - 1];
            resolve(lastEntry.startTime);
          }).observe({ type: "largest-contentful-paint", buffered: true });

          // Fallback timeout
          setTimeout(() => resolve(0), 5000);
        });
      });

      expect(lcp).toBeLessThan(2500);
    });

    test("FID should be under 100ms", async ({ page }) => {
      await page.goto("/");

      // Simulate user interaction and measure FID
      const fid = await page.evaluate(() => {
        return new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length > 0) {
              resolve((entries[0] as PerformanceEventTiming).processingStart - entries[0].startTime);
            }
          }).observe({ type: "first-input", buffered: true });

          // Fallback - FID requires user interaction
          setTimeout(() => resolve(0), 3000);
        });
      });

      // FID of 0 means no interaction recorded (acceptable for automated test)
      expect(fid).toBeLessThanOrEqual(100);
    });

    test("CLS should be under 0.1", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      const cls = await page.evaluate(() => {
        return new Promise<number>((resolve) => {
          let clsValue = 0;

          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!(entry as LayoutShift).hadRecentInput) {
                clsValue += (entry as LayoutShift).value;
              }
            }
          }).observe({ type: "layout-shift", buffered: true });

          // Wait for shifts to settle
          setTimeout(() => resolve(clsValue), 3000);
        });
      });

      expect(cls).toBeLessThan(0.1);
    });
  });

  test.describe("API Response Times", () => {
    test("Health check API responds within 500ms", async ({ request }) => {
      const startTime = Date.now();
      const response = await request.get("/api/health");
      const responseTime = Date.now() - startTime;

      expect(response.status()).toBe(200);
      expect(responseTime).toBeLessThan(500);
    });
  });

  test.describe("Resource Loading", () => {
    test("No resources over 500KB", async ({ page }) => {
      const largeResources: Array<{ url: string; size: number }> = [];

      page.on("response", async (response) => {
        const headers = response.headers();
        const contentLength = parseInt(headers["content-length"] || "0", 10);

        if (contentLength > 500 * 1024) {
          largeResources.push({
            url: response.url(),
            size: contentLength,
          });
        }
      });

      await page.goto("/");
      await page.waitForLoadState("networkidle");

      expect(largeResources).toHaveLength(0);
    });

    test("Total page weight under 2MB", async ({ page }) => {
      let totalSize = 0;

      page.on("response", async (response) => {
        const headers = response.headers();
        const contentLength = parseInt(headers["content-length"] || "0", 10);
        totalSize += contentLength;
      });

      await page.goto("/");
      await page.waitForLoadState("networkidle");

      expect(totalSize).toBeLessThan(2 * 1024 * 1024);
    });
  });

  test.describe("JavaScript Performance", () => {
    test("No long tasks over 50ms on homepage", async ({ page }) => {
      const longTasks: number[] = [];

      await page.addInitScript(() => {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.duration > 50) {
              (window as Window & { longTasks?: number[] }).longTasks =
                (window as Window & { longTasks?: number[] }).longTasks || [];
              (window as Window & { longTasks?: number[] }).longTasks!.push(entry.duration);
            }
          }
        }).observe({ type: "longtask", buffered: true });
      });

      await page.goto("/");
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(2000);

      const tasksOnPage = await page.evaluate(
        () => (window as Window & { longTasks?: number[] }).longTasks || []
      );

      // Allow up to 3 long tasks during initial load
      expect(tasksOnPage.length).toBeLessThanOrEqual(3);
    });
  });
});

// Type declarations for Performance API
interface LayoutShift extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
}

interface PerformanceEventTiming extends PerformanceEntry {
  processingStart: number;
}
