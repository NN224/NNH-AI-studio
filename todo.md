============================================================================
File: app/globals.css
Line: 158 to 160
Type: nitpick

Prompt for AI Agent:
In @app/globals.css around lines 158 - 160, The PR summary incorrectly states that --animate-shimmer was added to :root and .dark; update the summary to say the custom property --animate-shimmer is defined only inside the @theme inline block (not :root/.dark), and optionally mention the existing keyframes shimmer and .shimmer class references; while here, also consider consolidating the duplicated @keyframes shimmer and .shimmer definitions (symbols: --animate-shimmer, @theme inline, @keyframes shimmer, .shimmer) if you want to remove redundancy.

============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 368
Type: nitpick

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx at line 368, The live region in the ToolMessageRenderer component is set to aria-atomic="true", causing the whole region to be re-announced on any update; change aria-atomic to "false" on the top-level or alternatively move the aria-live/aria-atomic attributes into each individual tool card component (e.g., ToolCard or whatever renders each tool invocation) so updates only announce the changed card rather than the entire region.
Status: done
============================================================================
File: components/reviews/selected-reviews-bar.tsx
Line: 8 to 15
Type: nitpick

Prompt for AI Agent:
In @components/reviews/selected-reviews-bar.tsx around lines 8 - 15, Extract the duplicate SelectedReview interface into a shared module (e.g., export interface SelectedReview in a new types/reviews.ts) and update both components that declare the interface to import { SelectedReview } from that shared file; specifically remove the local SelectedReview declaration in selected-reviews-bar.tsx and the duplicate in the reviews page, add an import for SelectedReview where those files consume the type, and ensure the exported type matches the existing shape (id, reviewerName, starRating, comment, isReplied).

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx
Line: 831 to 833
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx around lines 831 - 833, The inline arrow in the render loop (onSelectionChange={(selected) => handleReviewSelection(review, selected)}) creates a new function per item; fix by memoizing the handler: create a useCallback-based factory (e.g., getReviewSelectionHandler) that returns (selected) => handleReviewSelection(review, selected) and use getReviewSelectionHandler(review) in the JSX, or alternatively make handleReviewSelection accept the review id and pass a stable callback via useCallback with appropriate dependencies so the same function instance is reused across renders.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx
Line: 23 to 30
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx around lines 23 - 30, The SelectedReview interface is duplicated; remove the local definition from app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx and consolidate it into a new shared types module (e.g., create and export interface SelectedReview from a file like components/reviews/types.ts or lib/types/reviews.ts). Update both page.tsx and components/reviews/selected-reviews-bar.tsx to import { SelectedReview } from that shared module (ensure the exported name matches the original interface) and delete the redundant interface declarations so both files use the single shared type.

============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 194
Type: potential_issue

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx at line 194, The code unsafely casts result to Record (const data = result as Record) even though result may be a primitive or an array; change this to a runtime type guard: check if result is a non-null object and not an array before treating it as a Record, and handle other cases (string/number/array/null) in separate branches (e.g., wrap primitives/arrays into a known shape or use a fallback empty object) so accesses on data are safe; update any downstream usage in tool-message-renderer (references to data/result) to follow those branches.
Status: done
============================================================================
File: lib/i18n/locale.ts
Line: 42 to 48
Type: nitpick

Prompt for AI Agent:
In @lib/i18n/locale.ts around lines 42 - 48, The cookie set in setLocaleCookie currently lacks the Secure attribute; update setLocaleCookie to append the Secure flag when running in HTTPS/production environments by detecting the runtime protocol (e.g., if typeof location !== "undefined" && location.protocol === "https") or when NODE_ENV is "production" and protocol is https, then include "; Secure" in the cookie string alongside path, max-age and samesite; ensure you still check typeof document === "undefined" at the top and continue to use LOCALE_COOKIE_NAME and encodeURIComponent(locale) as before.
Status: done
============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 227 to 246
Type: potential_issue

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx around lines 227 - 246, When handling toolName === "create_post", currently the code only returns PostPreviewCard when both data?.content and locationId exist, causing a silent fall-through when content exists but locationId is undefined; update the branch so that if data?.content is present but locationId is missing you render a clear fallback (e.g., an Error/Validation card or a small UI message) instead of falling through to the default "Completed" card. Locate the create_post branch and add an else-if that checks data?.content && !locationId and returns a concise error/fallback component (referencing PostPreviewCard, locationId, data.content, and onPublishPost to keep behavior consistent).
Status: done
============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 175 to 304
Type: nitpick

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx around lines 175 - 304, Wrap the ToolResultRenderer component with React.memo to avoid unnecessary re-renders; import memo from React and export the memoized component instead of the raw function, e.g. memo(ToolResultRenderer). Provide an optional custom equality function that shallow-compares primitive props (toolName, locationId) and compares result and the callbacks (onApproveReply, onPublishPost, onActionClick) by reference to ensure re-render only when those actually change. Ensure the memoized export replaces any existing default export or usages of ToolResultRenderer.
Status: done
============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 330 to 400
Type: nitpick

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx around lines 330 - 400, The ToolMessageRenderer function is not memoized, causing unnecessary re-renders when parent props change; import React's memo and wrap the component export with memo (e.g., replace the current "export function ToolMessageRenderer" pattern with a memoized export or assign memo(ToolMessageRenderer) to the exported identifier) so it only re-renders when its props change; ensure you import memo from "react" and preserve the existing prop types (ToolMessageRendererProps) and optionally set ToolMessageRenderer.displayName = "ToolMessageRenderer" for debugging.
Status: done
============================================================================
File: components/reviews/get-review-link-dialog.tsx
Line: 533 to 563
Type: potential_issue

Prompt for AI Agent:
In @components/reviews/get-review-link-dialog.tsx around lines 533 - 563, Replace the non-semantic label + role="group" wrapper with a semantic fieldset and legend: remove posterStyleLabelId and its useId usage, wrap the options in a and render the former label text as a , keep the buttons mapping over (Object.keys(posterStyles) as PosterStyle[]) and their onClick to setSelectedStyle(key) and aria-pressed logic unchanged; ensure any aria-labelledby references to posterStyleLabelId are removed and that styling classes are moved from the old label/div to the new fieldset/legend as needed for visual parity.

============================================================================
File: lib/ai/tools.ts
Line: 1667 to 1692
Type: nitpick

Prompt for AI Agent:
In @lib/ai/tools.ts around lines 1667 - 1692, The execute handler validates region/language but does not cap the length of the query, which could allow extremely long inputs to strain the DB; update the validation for the query parameter (used in execute, and referenced as escapedQuery/wildcardQuery) to enforce a reasonable max length (e.g., 256–1024 chars) and return the existing error-style response when exceeded; implement the check either in the input schema or immediately in the execute function before calling escapeLikePattern and building wildcardQuery so overly long queries are rejected early.

============================================================================
File: lib/ai/tools.ts
Line: 1552 to 1571
Type: potential_issue

Prompt for AI Agent:
In @lib/ai/tools.ts around lines 1552 - 1571, Unify the inconsistent displayName logic by extracting a shared helper (e.g., formatCategoryDisplayName) that implements the title-casing logic used in toTitleCase (split on /[:/ _-]+/, filter, capitalize first letter of each word and lowercase the rest, then join with spaces), then replace the inline toTitleCase usage in lib/ai/tools.ts and the simpler capitalization in update_profile_field with calls to formatCategoryDisplayName (use the helper wherever displayName for categories is generated, keeping function name formatCategoryDisplayName or similar and referencing existing symbols to locate the call sites).

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/overview-client.tsx
Line: 332 to 342
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/overview-client.tsx around lines 332 - 342, The unmount cleanup useEffect redundantly clears saveTimeoutRef even though the save effect already clears it; remove the duplicate clearTimeout(saveTimeoutRef.current) from the top-level return cleanup and keep only the analysisTimeoutRef clearing there (or conversely remove the saveTimeoutRef clearing from the save effect cleanup) so that only one place manages clearing saveTimeoutRef; locate references to analysisTimeoutRef, saveTimeoutRef and the useEffect that returns the cleanup in overview-client.tsx to apply the change.
Status: done
============================================================================
File: drizzle/0040_insights_engine_v3.sql
Line: 191
Type: potential_issue

Prompt for AI Agent:
In @drizzle/0040_insights_engine_v3.sql at line 191, The foreign key constraint scheduled_reports_created_by_profiles_id_fk on scheduled_reports(created_by) currently uses ON DELETE NO ACTION which can fail or leave orphaned rows when a profiles(id) is removed; update the constraint so that the FK references public.profiles(id) uses ON DELETE SET NULL (and keep ON UPDATE NO ACTION) so deleted profiles null out created_by—modify the ALTER TABLE that defines scheduled_reports_created_by_profiles_id_fk to use ON DELETE SET NULL.

============================================================================
File: app/actions/locations.ts
Line: 322 to 339
Type: nitpick

Prompt for AI Agent:
In @app/actions/locations.ts around lines 322 - 339, The phone validation is too permissive: it blindly prepends "+" when loc.phone matches /^[0-9]{10,15}$/ which can produce invalid E.164 numbers; replace this logic in the block that reads loc.phone and sets updatePayload.phoneNumbers/updateMaskFields with a strict E.164 check (e.g., require /^\+[1-9]\d{9,14}$/) and only accept phones that already match that pattern; if you still want to attempt normalization, use a proper parsing/normalization step (or a library) and emit a warning via the existing logger when auto-correcting, otherwise skip adding phoneNumbers to updatePayload. Ensure you update the code paths that refer to phone, updatePayload.phoneNumbers, and updateMaskFields to reflect the stricter validation and add the warning log when auto-fixing.

============================================================================
File: lib/db/schema.ts
Line: 4269 to 4332
Type: potential_issue

Prompt for AI Agent:
In @lib/db/schema.ts around lines 4269 - 4332, The competitor_tracking table defines selectOwn/insertOwn/deleteOwn policies but lacks an UPDATE policy, preventing authenticated users from modifying rows (e.g., toggling isActive or track flags); add an updateOwn pgPolicy for competitorTracking that grants the authenticatedRole FOR "update" and uses the same row ownership check as selectOwn/deleteOwn (use sql${table.locationId} IN (SELECT l.id FROM locations l JOIN google_accounts ga ON l.account_id = ga.id WHERE ga.profile_id = auth.uid())) and, if desired, include a WITH CHECK using the same expression to restrict allowed updated values.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx
Line: 319 to 324
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx around lines 319 - 324, The current formatNumber function returns "1.0k" for values like 1000; update formatNumber to strip trailing ".0" when the divided result is an integer by computing const v = value / 1000 and returning ${Number.isInteger(v) ? v.toString() : v.toFixed(1)}k for values >= 1000 (leave smaller values as before); modify the formatNumber function accordingly so whole-k results render as "1k" while non-whole results keep one decimal.
Status: done
============================================================================
File: drizzle/0040_insights_engine_v3.sql
Line: 219 to 313
Type: potential_issue

Prompt for AI Agent:
In @drizzle/0040*insights_engine_v3.sql around lines 219 - 313, All RLS policies (e.g., competitor_snapshots_select_own, competitor_tracking_select_own, geo_grid_configs*, geo*grid_results_select_own, insight_events_select_own, insight_predictions_select_own, perf_cache_select_own, report_history_select_own, scheduled_reports*) reference wrong column names; update every JOIN condition that uses l.google_account_id to l.account_id and every WHERE condition that uses ga.user_id to ga.profile_id so the USING/WITH CHECK subqueries point to existing columns (apply this change inside the SELECT ... JOIN google_accounts ga ON ... and the WHERE ga.user_id = auth.uid() fragments for each named policy).

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards.tsx
Line: 56 to 99
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards.tsx around lines 56 - 99, TrendBadge currently renders icons for up/down but not for the "stable" direction; update TrendBadge to render a neutral icon (e.g., Minus or Equal) when isNeutral is true for visual consistency and accessibility—import the chosen icon and add a conditional JSX fragment like the existing TrendingUp/TrendingDown branches to render it (referencing TrendBadge, isNeutral, Badge, and the TrendingUp/TrendingDown usages to locate where to insert the neutral icon).

============================================================================
File: app/actions/dashboard-bridge.ts
Line: 237 to 246
Type: nitpick

Prompt for AI Agent:
In @app/actions/dashboard-bridge.ts around lines 237 - 246, The current branch silently returns empty stats when ctx.helpers.verifyLocationOwnership(input.locationId) fails; add debug-level logging immediately before the return to record denied access for troubleshooting (include the input.locationId and any available caller/context identifier such as ctx.user?.id or ctx.sessionId) while preserving the existing behavior of returning totalEdits: 0, accuracyScore: 0, preferences: []; update the block around verifyLocationOwnership to call ctx.logger.debug (or the existing logger used in this module) with a clear message and the relevant identifiers so developers can trace authorization denials without changing the client-facing response.

============================================================================
File: lib/services/ai-learning-service.ts
Line: 249 to 278
Type: nitpick

Prompt for AI Agent:
In @lib/services/ai-learning-service.ts around lines 249 - 278, The current batch memory write uses Promise.all which will abort and lose successes if any recordMemory call fails; change the logic that builds memoryWrites (the array of recordMemory promises) to await Promise.allSettled(memoryWrites) instead of Promise.all, then iterate the results to count successful writes and set preferencesUpdated from that success count (use the settled result statuses to filter fulfilled entries), and handle or log rejected entries (including their reason) so failures are resilient while still marking preferencesUpdated correctly.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx
Line: 225 to 265
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx around lines 225 - 265, The effect uses a mounted flag but doesn't cancel the in-flight request; update the useEffect in performance-section.tsx to create an AbortController, pass controller.signal into getInsightsPerformance (or extend that function to accept a signal), call controller.abort() in the cleanup, and in fetchData catch and ignore abort errors (treat them as non-fatal and avoid setError), while retaining the mounted guard for extra safety; reference the existing useEffect, fetchData, getInsightsPerformance, mounted variables and ensure setIsLoading(false) is skipped when the request was aborted or component unmounted.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/error.tsx
Line: 23 to 41
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/error.tsx around lines 23 - 41, The useEffect currently always calls console.error with full error details (error.message, error.digest, error.stack), which can expose internal stack traces in production; modify the useEffect to conditionally log full details only in development (e.g., check NODE_ENV or an isDev flag) and in production either omit console.error or log only minimal/non-sensitive context (e.g., a short message and digest), while still sending the full error to Sentry via Sentry.captureException; update the block around useEffect/console.error/Sentry.captureException to implement this conditional logging behavior.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/competitors/competitors-section.tsx
Line: 68 to 81
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/competitors/competitors-section.tsx around lines 68 - 81, The FeaturePreview component uses hardcoded dark-theme classes (bg-zinc-900/50, border-zinc-800, text-zinc-500); update the JSX inside the FeaturePreview function to use theme-aware Tailwind utilities so it adapts to light and dark modes (e.g., provide light defaults and dark: variants such as bg-white dark:bg-zinc-900/50, border-neutral-200 dark:border-zinc-800, text-neutral-700 dark:text-zinc-500) so the card styles respond to both themes.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx
Line: 267 to 334
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx around lines 267 - 334, Extract the magic number thresholds used in the insights useMemo into named constants so they are configurable and self-documenting: replace 1000, 5, and 2 with clearly named constants (e.g., HIGH_VISIBILITY_THRESHOLD, GOOD_CONVERSION_THRESHOLD, LOW_CONVERSION_THRESHOLD) and use those constants in the conditional checks inside the insights useMemo (the block that computes views, conversionRate via calculateConversionRate, and maps/search comparisons that call calculatePercentage); ensure the constants are declared near the top of the module or imported from a config file and update any related descriptions/formatting that rely on those values.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/competitors/competitors-section.tsx
Line: 16 to 62
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/competitors/competitors-section.tsx around lines 16 - 62, The pulsing badge in CompetitorsSection (the div rendering Sparkles with class "absolute -top-2 -right-2 p-1.5 rounded-full bg-amber-500 animate-pulse") doesn't respect prefers-reduced-motion; replace the static "animate-pulse" with motion-aware classes such as "motion-safe:animate-pulse motion-reduce:animate-none" (or apply equivalent prefers-reduced-motion CSS or a reduced-motion hook) so users who request reduced motion won't see the pulsing effect.

============================================================================
File: app/actions/ai-learning.ts
Line: 296
Type: nitpick

Prompt for AI Agent:
In @app/actions/ai-learning.ts at line 296, Translate the inline Arabic comment on the generateEmbedding option to English for consistency: replace "ضروري لتفعيل Semantic Search (RAG)" with an English comment such as "// Required for Semantic Search (RAG)" next to the generateEmbedding property (refer to the generateEmbedding line in app/actions/ai-learning.ts) so the intent remains clear.

============================================================================
File: hooks/use-throttled-action.ts
Line: 26 to 60
Type: nitpick

Prompt for AI Agent:
In @hooks/use-throttled-action.ts around lines 26 - 60, The JSDoc for useThrottledAction is misleadingly worded like a debounce; update the description (around the top comment for useThrottledAction) to clearly state this is a throttle: say it "Limits action execution to once per delay period; when called during an active throttle window it will schedule a trailing call instead of executing immediately" and remove the phrase "the previous call is cancelled and a new one is scheduled" so readers understand useThrottledAction (and its options: delay, leading, trailing) implements throttling semantics rather than debouncing.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 300 to 310
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx around lines 300 - 310, The retry currently toggles selectedMonth to null to retrigger the useEffect; instead extract the fetching logic inside the useEffect into a named async function (e.g., fetchSearchKeywords or fetchRankKeywords) and call that function both from the useEffect and from the Button onClick handler; update the onClick to clear error via setError(null) and then call fetchSearchKeywords(), leaving setSelectedMonth unchanged, and ensure useEffect still calls fetchSearchKeywords when dependencies change.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/page.tsx
Line: 75 to 97
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/page.tsx around lines 75 - 97, Replace the sequential null-check/error-path queries with a single, explicit result from the data-access layer: change the DAL that currently returns null for failures to a discriminated-union type (e.g., { kind: "ok", data }, { kind: "unauthorized" }, { kind: "not_found" }, { kind: "error", error }) and update this page's logic to switch on that union instead of re-running createClient()/supabase.auth.getUser() and db.query.locations.findFirst(); specifically modify the DAL call that produced insightsData to return the failure reason, then in page.tsx inspect the returned kind (handle "unauthorized" by redirecting via createClient().auth.getUser result if needed, "not_found" by calling notFound(), "ok" by rendering data, and "error" by throwing or logging) so you avoid redundant sequential queries (refer to symbols insightsData, createClient, supabase.auth.getUser, db.query.locations.findFirst, locations.id, locationId).

============================================================================
File: app/api/agent/pending-actions/route.ts
Line: 114 to 117
Type: potential_issue

Prompt for AI Agent:
In @app/api/agent/pending-actions/route.ts around lines 114 - 117, The loop over pendingDrafts causes an N+1 by calling db.query.reviews.findFirst per draft; instead batch-fetch all needed reviews using a single query with inArray (add inArray to imports) on reviews.id with the array of draft.reviewId values, build a map from review.id to review, then replace the per-iteration db.query.reviews.findFirst call with a lookup into that map (refer to pendingDrafts, reviews, db.query.reviews.findFirst and inArray).

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx
Line: 355 to 365
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx around lines 355 - 365, The UI is currently rendering the raw error object in the Card when (error || !data); update the render branch in performance-section so it shows a generic, localized message (e.g. use t("try_again_later") or a new t key like t("failed_load_performance_details")) instead of printing the error variable, and send the detailed error to logs/monitoring (e.g., console.error(error) or call your Sentry capture function) so debugging info is preserved but not exposed to users; modify the block that references error and data and keep the existing Card and heading (BarChart3, Card, and t("failed_load_performance")) while removing direct rendering of the error variable.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/overview-client.tsx
Line: 299 to 321
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/overview-client.tsx around lines 299 - 321, The cleanup captures a stale chatId and fire-and-forget async IIFE may not complete; create and use a mutable ref (e.g., chatIdRef) that is kept in sync with chatId and read that ref inside the cleanup instead of the closed-over chatId, and replace the fire-and-forget save with a reliable unload-safe save path (use navigator.sendBeacon with serialized pendingMessages/pendingJson when available, or ensure the save is awaited via a synchronous visibilitychange/unload handler) while still updating lastSavedMessagesRef and handling errors; update references to saveTimeoutRef, latestMessagesJsonRef, latestMessagesRef, lastSavedMessagesRef, and saveChatMessagesAction accordingly.

============================================================================
File: hooks/use-throttled-action.ts
Line: 122 to 124
Type: potential_issue

Prompt for AI Agent:
In @hooks/use-throttled-action.ts around lines 122 - 124, The current implementation of the throttled function in use-throttled-action.ts returns "undefined as R" when a call is suppressed (leading=true, trailing=false), which is type-unsafe; change the throttled action's signature to return Promise (update the generic/return type wherever the hook returns the throttled function, e.g., the useThrottledAction return type and the function type for the returned action) and remove the unsafe cast so the early-return becomes Promise.resolve(undefined); after this change, update all callers to handle a possible undefined result (or alternatively implement one of the other suggested options if you prefer throwing a ThrottledError or returning a cached last result).

============================================================================
File: app/actions/insights.ts
Line: 392 to 397
Type: potential_issue

Prompt for AI Agent:
In @app/actions/insights.ts around lines 392 - 397, The schema currently uses a module-level currentYear constant so the year max becomes stale across year boundaries; change getSearchKeywordsSchema from a module-level constant to a function that computes currentYear at call/validation time and returns the z.object(schema) (e.g., rename to makeSearchKeywordsSchema or keep getSearchKeywordsSchema as a function) and inside compute const currentYear = new Date().getFullYear(); then use year: z.number().int().min(2020).max(currentYear + 5).optional() so the max is evaluated per request/validation.

============================================================================
File: lib/google/performance-service.ts
Line: 580 to 588
Type: nitpick

Prompt for AI Agent:
In @lib/google/performance-service.ts around lines 580 - 588, Add a brief clarifying comment above the month/year default logic in performance-service.ts (around the targetYear, targetMonth, adjustedYear variables) explaining that we default to the previous month because current-month data is incomplete and that adjustedYear handles the January edge-case (decrementing the year when previous month resolves to December of prior year); keep the comment concise and reference now, targetYear, targetMonth, and adjustedYear so future readers understand the ternary chains.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/rank-tracking-section.tsx
Line: 37 to 42
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/rank-tracking-section.tsx around lines 37 - 42, Replace the non-semantic div used for the rank tracking loading region with a semantic section element: in rank-tracking-section.tsx swap the opening to a with the same attributes (remove role="region") and update the matching closing tag accordingly so the component (rank-tracking-section) uses a proper element for accessibility.

============================================================================
File: lib/google/types/performance.ts
Line: 286 to 309
Type: potential_issue

Prompt for AI Agent:
In @lib/google/types/performance.ts around lines 286 - 309, The three date helpers are inconsistent: formatDateString uses UTC while googleDateToDate and dateToGoogleDate use local time; change them to UTC consistently by (1) updating googleDateToDate to construct the Date via Date.UTC (e.g. return new Date(Date.UTC(gDate.year, gDate.month - 1, gDate.day))), and (2) updating dateToGoogleDate to read UTC components (use getUTCFullYear(), getUTCMonth()+1, getUTCDate()) so all functions (googleDateToDate, dateToGoogleDate, formatDateString) operate in UTC and avoid off-by-one day errors.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx
Line: 183 to 196
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx around lines 183 - 196, The preview flow currently only handles thrown exceptions but ignores when previewGridAction returns success: false; update the logic after calling previewGridAction to check if result.success is false and in that branch call setPreviewPoints([]), log the returned result.error (e.g., console.error("[GeoGridSetup] Preview failed:", result.error)), and show a user-facing toast.error using t("failed_preview_grid") so failures surface to users; make this change around the existing call to previewGridAction and where setPreviewPoints is set so both success and failure paths are handled.
Status: done
============================================================================
File: app/actions/ai-learning.ts
Line: 271 to 301
Type: nitpick

Prompt for AI Agent:
In @app/actions/ai-learning.ts around lines 271 - 301, The loop over analysis.patterns performs serial awaits to recordMemory causing slow sequential DB writes; modify the block in the ai-learning handler that iterates patterns to build an array of promises (calling recordMemory for each pattern with the same payload/composite metadata used now, including generateEmbedding flag and source info) and then await Promise.all(promises) so writes run concurrently; ensure you still push pattern.category into memoriesRecorded after Promise.all (or map responses back to preserve order) and preserve error handling/logging around the concurrent batch.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 287 to 288
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx around lines 287 - 288, The code assumes data?.keywords[0]?.impressions is the largest; instead compute the true maximum explicitly by iterating the data?.keywords array (e.g., using Array.prototype.reduce or Math.max over mapped impressions) and assign that to maxImpressions so bar scaling is robust; update the variable named maxImpressions in search-keywords-card.tsx to use this computed maximum rather than the first element.

============================================================================
File: app/actions/ai-learning.ts
Line: 303 to 315
Type: potential_issue

Prompt for AI Agent:
In @app/actions/ai-learning.ts around lines 303 - 315, The non-idempotent insight key uses Date.now() which will produce duplicates on retries; change the key passed to recordInsight to a deterministic value using the draftId (and optionally locationId) such as correction*insight*${draftId} or correction_insight_${locationId}_${draftId} so retries are idempotent; update the call to recordInsight in the block where analysis.editSeverity === "substantial" to replace correction_insight_${Date.now()} with the deterministic key and ensure draftId is in scope or passed into the surrounding function.

============================================================================
File: lib/google/performance-service.ts
Line: 574 to 671
Type: potential_issue

Prompt for AI Agent:
In @lib/google/performance-service.ts around lines 574 - 671, The error responses in getSearchKeywords are missing the isRetryable flag; update all error return objects inside getSearchKeywords (including the "Location not found", "No Google account linked...", "Failed to get valid access token...", "Location does not have a Google location ID", GoogleApiError branch, and the generic catch return) to include an appropriate isRetryable boolean (match the retry semantics used in getLocationPerformance: transient/auth errors true/false accordingly). Also add isRetryable?: boolean to the SearchKeywordsServiceResult type in types/performance.ts so the property is accepted by the function's return values.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 506 to 521
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx around lines 506 - 521, formatTimeAgo currently returns hardcoded English strings; change it to use the app's i18n translator by either (a) accepting a translation function parameter (e.g., formatTimeAgo(date: Date, t: (key: string, opts?: any)=>string)) and replacing "just now", "m ago", "h ago", "d ago" with calls to t('...')/t('time.minutes', {count: diffMins}) etc., or (b) move formatTimeAgo into the component where useTranslations() is available and call t(...) directly; update every call site (locations using formatTimeAgo) to pass/avail the translation function and ensure pluralization/units use the translation keys used across the app.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/page.tsx
Line: 36 to 62
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/page.tsx around lines 36 - 62, The generateMetadata function currently queries db.query.locations.findFirst using params and returns location-specific title/description without authentication; change it so you check user authentication first (e.g., call your session/auth helper used elsewhere in the app) and only perform the DB lookup (locations.findFirst) if the session is valid; when there is no authenticated session return a generic, non-identifying metadata payload (e.g., generic title/description) to prevent leakage of locationName or address locality, and ensure you reference generateMetadata and the db.query.locations.findFirst call when making the change.

============================================================================
File: app/data/insights.ts
Line: 450 to 456
Type: potential_issue

Prompt for AI Agent:
In @app/data/insights.ts around lines 450 - 456, The call to getPerformanceComparison is using the raw date variable end instead of the computed period end (rangeEnd / range.end), causing incorrect comparison windows; update the invocation in the block around getPerformanceComparison to pass rangeEnd (and likewise use previousRangeEnd/previousRange.end for previousEnd if those computed variables exist) instead of end/previousEnd so the comparison uses the actual range boundaries used elsewhere.

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 1543 to 1556
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 1543 - 1556, The current check flags any occurrence of "await " in a file with '"use client"' which causes false positives; change the detection logic used around content/includes("await ") and content.includes('"use client"') to only flag module-level/top-level awaits or async handler declarations without loading UI: replace the simple content.includes("await ") test with a narrower pattern that detects (a) top-level awaits (e.g., lines starting with optional whitespace then "await" outside any function scope) or (b) async function/arrow-function declarations (e.g., "async function", "const foo = async", "foo = async") that appear at module scope, and keep the existing hasLoadingIndicator check before pushing the issues object (rule "missing-loading-state"); use the existing hasLoadingIndicator variable and the same issues.push shape to report only when these stricter patterns are matched.

============================================================================
File: lib/seo/geo-grid-service.ts
Line: 166 to 168
Type: potential_issue

Prompt for AI Agent:
In @lib/seo/geo-grid-service.ts around lines 166 - 168, The calculation of stepKm can divide by zero when gridSize is 1; update the logic around halfGrid and stepKm in geo-grid-service.ts so that when gridSize <= 1 you set stepKm = 0 (and treat halfGrid appropriately) to ensure rowOffset/colOffset remain zero for the single-center cell, otherwise compute stepKm = (radiusKm \* 2) / (gridSize - 1) as before; adjust any downstream code using stepKm, rowOffset, or colOffset so they handle the stepKm = 0 case (references: gridSize, halfGrid, stepKm, rowOffset, colOffset).

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx
Line: 196 to 199
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx around lines 196 - 199, The useEffect that resets pagination currently depends only on keywords.length so it won't run when the keywords array content changes but length stays the same; update the dependency to a stronger signal (e.g., the keywords array reference or a derived key) so the effect fires on content change — for example, derive a stable hash or join of keyword IDs (from your keywords items) or use the keywords reference itself in the useEffect dependency array used alongside setCurrentPage in the component where useEffect(() => setCurrentPage(0), [keywords.length]) is declared.
Status: done
============================================================================
File: lib/seo/geo-grid-service.ts
Line: 225 to 246
Type: potential_issue

Prompt for AI Agent:
In @lib/seo/geo-grid-service.ts around lines 225 - 246, The fetch call to DATAFORSEO_MAPS_ENDPOINT in the function that builds postData lacks a timeout, so a hung external API will stall the grid check; wrap the fetch in an AbortController (or use AbortSignal.timeout()) and pass the signal to fetch, set a reasonable timeout value, and handle abort/timeout errors in the same error branch that returns { ...point, rank: null, competitors: [], error: ... } so timed-out requests produce a clear error string (e.g., "Timeout") instead of hanging; update the fetch invocation and the error handling around response.ok to account for aborted/timeout exceptions and include the unique symbols DATAFORSEO_MAPS_ENDPOINT, DATAFORSEO_LOGIN, DATAFORSEO_PASSWORD, and the point result object to locate the change.

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 198 to 232
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 198 - 232, The scanner in stripCommentsAndStrings currently hardcodes ts.createScanner(..., ts.LanguageVariant.Standard) which can misparse JSX in .tsx files; update stripCommentsAndStrings to accept or detect the file path/extension and pass ts.LanguageVariant.JSX when processing .tsx (or expose a variant parameter), i.e., detect ".tsx" and use LanguageVariant.JSX with ts.createScanner (keep using the same token loop and replacement logic) so JSX tokens are handled correctly.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 307 to 341
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx around lines 307 - 341, handleRunCheck currently updates state after async calls without guarding for unmounts; add an isMounted ref in the component (e.g., const isMounted = useRef(false) set true in a useEffect and false on cleanup) and check isMounted.current before calling setResult and setIsRunning to avoid updating an unmounted component; additionally, if runGeoGridCheckAction/getGeoGridResultsAction support cancellation, create an AbortController inside handleRunCheck, pass its signal to those actions and abort it on component unmount (or when starting a new run) so pending requests are cancelled instead of resolving after unmount.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx
Line: 313 to 327
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx around lines 313 - 327, The MapIcon Button currently only stops propagation and does nothing; replace the no-op with a real action by wiring the button to a handler (e.g., props.onViewGeoGrid or a local function openGeoGrid) and invoke it inside the onClick (after e.stopPropagation()). Update the KeywordsTable component signature to accept onViewGeoGrid (or use an existing handler if present), call onViewGeoGrid(itemId or row data) from the Button onClick, and keep the cn/isSelected styling and aria-label intact so the button opens the geo-grid view instead of being a no-op.
Status: done
============================================================================
File: scripts/pre-deploy-audit.ts
Line: 633 to 659
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 633 - 659, The hasInteractivity detection is missing React 19 client-only hooks; update the boolean expression that builds hasInteractivity (the chain of content.includes checks) to also check for "useFormState", "useFormStatus", "useOptimistic", and "useActionState" so these hooks are treated as interactive like the existing entries (e.g., alongside "useForm", "useQuery", "useMutation", "useAtom", "motion."). Ensure you add those four content.includes checks in the same style and ordering as the rest of the list.

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 1321 to 1359
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 1321 - 1359, The recursive detectCycle function currently creates a new array on each call by using [...pathStack]; remove that unnecessary copy by passing the same pathStack reference into recursive calls, push the current node onto pathStack once before iterating children and ensure you pop it after exploring each child (and before every return) so stack state is restored; also keep recursionStack.delete(node) and visited behavior intact, and if you want to continue searching for all cycles avoid returning immediately on the first found cycle inside detectCycle (adjust return/break logic accordingly) — update calls in detectCycle to stop using [...pathStack] and manage push/pop cleanup instead.

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 970 to 981
Type: potential_issue

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 970 - 981, The conditional that detects default exports (the if block checking file.includes(...) and the subsequent defaultExportMatches loop using content.matchAll and getLineNumber) is missing Next.js special filenames that must allow default exports; update the exclusion check to also skip files that include "route.ts", "middleware.ts", "instrumentation.ts", "global-error.tsx", "template.tsx", and "default.tsx" so the issues.push block does not flag those files for the "no-default-export" rule.

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 1361 to 1367
Type: potential_issue

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 1361 - 1367, The loop over importGraph currently breaks on the first detectCycle(file, []) true, so only one cycle is reported; remove the break and let the loop iterate all keys (do not exit early) and ensure detectCycle no longer returns early on finding a cycle but continues traversal to collect additional cycles; update detectCycle (and any shared state like visited, currentPath, and a cycles collection variable) to record each detected cycle and keep exploring other neighbors so multiple cycles are discovered and pushed to the cycles array before the outer loop finishes.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 462 to 489
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx around lines 462 - 489, Replace the semantic-mismatch table markup by rendering a div-based grid: change the outer to a container that keeps the existing gridTemplateColumns style and aria-label (t("geo_grid_visualization")), then replace each with and each cell with that contains the existing ; preserve the same keys (use the current point-based key or cell-${rowIndex}-${colIndex}) and pass rank={point?.rank ?? null} to GridCell, and remove the className="contents" hack so assistive tech sees proper grid/row/gridcell semantics while keeping the visual CSS grid behavior driven by gridSize and points.

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 989 to 991
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 989 - 991, The current heading/label regex that starts with "]\*)?>" plus a negative lookahead "(?![\s{', then capture the element's inner text after trimming leading whitespace and stop at the next '<' to avoid nested tags—update the regex used in the "Headings and labels" array entry in scripts/pre-deploy-audit.ts accordingly.

============================================================================
File: app/data/insights.ts
Line: 395 to 424
Type: potential_issue

Prompt for AI Agent:
In @app/data/insights.ts around lines 395 - 424, The success and low-engagement alerts are using hardcoded English instead of i18n; update the alerts pushed in the top3Count block (where topKeyword is computed and alerts.push for type "success") and the engagement check (where analytics.actions and ENGAGEMENT_THRESHOLDS are used) to use the translation helper t() for title and description strings (e.g., replace the literal title You're now #... and its description, and the "Boost your visibility" title and description) and add appropriate translation keys such as alerts.successTopRanking.title/description and alerts.infoLowEngagement.title/description so localization is consistent with the declined-ranking alert that already uses t().

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 516 to 520
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 516 - 520, The code defines locationIdOptionalSchema with a regex plus redundant scan.includes checks; remove the explicit string checks and rely solely on the regex match to detect optional/nullish/nullable zod schemas. Update the locationIdOptionalSchema assignment to only evaluate the regex against scan (i.e., keep /locationId\s:\sz\.[\w.()]+\.uuid\(\)\.(optional\(\)|nullish\(\)|nullable\(\))/m.test(scan)), and remove the subsequent scan.includes("locationId: z.string().uuid().optional()") / nullish() / nullable() ORs to eliminate duplication while still using the same scan variable and preserving behavior of the locationIdOptionalSchema boolean.

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/section-tabs.tsx
Line: 85 to 95
Type: potential_issue
