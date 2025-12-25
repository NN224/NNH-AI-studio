// lib/inngest/client.ts
import { Inngest } from "inngest";

// Define event types for type-safety
type Events = {
  "app/sync.locations": {
    data: {
      accountId?: string; // Optional: sync specific account only
    };
  };
  "app/sync.reviews": {
    data: {
      locationId?: string; // Optional: sync specific location only
    };
  };
  "app/sync.all": {
    data: Record<string, never>; // Trigger both sync operations
  };
};

export const inngest = new Inngest({
  id: "nnh-ai-studio",
  schemas: new Map() as never, // Type workaround for events
});

// Export typed event sender
export type InngestEvents = Events;
