// lib/inngest/utils/google-list-error.ts
// What sync-locations does when Google refuses the location list.
import { NonRetriableError } from "inngest";
import { googleErrorStatus } from "@/lib/google/business-locations";

/**
 * Rate limits and Google server errors are retried by Inngest (the error is
 * returned as is); auth and every other refusal stop the run.
 */
export function syncListError(error: unknown, accountId: string): Error {
  const status = googleErrorStatus(error);
  if (status === 429 || (status !== undefined && status >= 500)) {
    return error instanceof Error ? error : new Error(String(error));
  }
  if (status === 401 || status === 403) {
    return new NonRetriableError(
      `Google rejected the request (${status}) for account ${accountId}; status left unchanged, the next token refresh decides`,
    );
  }
  const message = error instanceof Error ? error.message : "";
  return new NonRetriableError(
    `Failed to fetch locations: ${message !== "" ? message : "Unknown error"}`,
  );
}
