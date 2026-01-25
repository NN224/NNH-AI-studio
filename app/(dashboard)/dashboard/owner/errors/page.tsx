import { getSentryIssuesAction } from "@/app/actions/owner/sentry";
import { ErrorsPageClient } from "./errors-page-client";

/**
 * Owner error logs page.
 * Fetches Sentry issues on the server. Passes initial data to client;
 * refresh and tab changes run via Server Actions.
 */
export default async function ErrorLogsPage() {
  const response = await getSentryIssuesAction({
    query: "is:unresolved",
    limit: 50,
  });

  const initialResult =
    response.success && response.data ? response.data : null;

  return <ErrorsPageClient initialResult={initialResult} />;
}
