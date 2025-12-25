// app/api/inngest/route.ts
import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { syncLocations, syncReviews } from "@/lib/inngest/functions";

// Create the Inngest API handler
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [syncLocations, syncReviews],
});
