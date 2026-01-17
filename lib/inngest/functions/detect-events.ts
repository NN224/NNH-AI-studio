import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import {
  detectEvents,
  saveDetectedEvents,
} from "@/lib/services/event-correlation-service";

/**
 * Daily job to detect and correlate events
 * Runs at 2 AM every day
 */
export const detectEventsJob = inngest.createFunction(
  { id: "detect-insight-events", name: "Detect Insight Events" },
  { cron: "0 2 * * *" }, // 2 AM daily
  async ({ step }) => {
    // 1. Get all active locations
    const allLocations = await step.run("get-locations", async () => {
      return db.query.locations.findMany({
        columns: { id: true },
      });
    });

    if (!allLocations || allLocations.length === 0) {
      return { processed: 0, message: "No locations found" };
    }

    const results: Array<{ locationId: string; eventsDetected: number }> = [];

    // 2. Process each location
    for (const location of allLocations) {
      const result = await step.run(
        `detect-events-${location.id}`,
        async () => {
          const endDate = new Date();
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - 1); // last 24 hours

          const events = await detectEvents(location.id, startDate, endDate);

          if (events.length > 0) {
            await saveDetectedEvents(location.id, events);
          }

          return { locationId: location.id, eventsDetected: events.length };
        },
      );
      results.push(result);
    }

    return {
      processed: allLocations.length,
      details: results,
    };
  },
);
