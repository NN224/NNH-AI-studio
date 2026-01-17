============================================================================
File: app/actions/notification-preferences.ts
Line: 88 to 89
Type: potential_issue

Prompt for AI Agent:
In @app/actions/notification-preferences.ts around lines 88 - 89, The variable \_updates is unused; remove the redundant assignment and either use the already destructured updates directly or, if a rename was intended, assign const updates = ... accordingly. Specifically, delete the line const \_updates = updates; (and its comment) and ensure subsequent code references updates (from const { locationId, ...updates } = input;) instead of \_updates.
Status: done

============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 171
Type: potential_issue

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx at line 171, The line "const data = result as Record;" unsafely asserts when result may be null/undefined; modify the ToolMessageRenderer logic to guard result before casting (e.g., check if result == null and handle early by returning/using a safe fallback) or use a safe default like an empty object before the cast; reference the variables "result" and "data" in the component so callers won't attempt to access properties on a null/undefined value.
Status: done

============================================================================
File: app/api/agent/pending-actions/route.ts
Line: 37 to 46
Type: refactor_suggestion

Prompt for AI Agent:
In @app/api/agent/pending-actions/route.ts around lines 37 - 46, The route currently trusts raw query params (locationId, type) instead of validating them; add a Zod schema (e.g., const QuerySchema = z.object({ locationId: z.string().uuid(), type: z.enum(["reviews","posts"]).optional() })) and validate the parsed searchParams (use QuerySchema.safeParse or try/catch around QuerySchema.parse) before proceeding; if validation fails, return NextResponse.json({ error: "Invalid input", details: validation.error or validation.errors }, { status: 400 }) and remove the existing manual locationId check so downstream code uses the validated values (locationId, type).
Status: done

============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 344 to 374
Type: potential_issue

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx around lines 344 - 374, Add an accessibility live region so screen readers announce tool state changes: update the container that renders the toolInvocations map (the outer div currently with className "space-y-3" that contains the MarkdownRenderer and the toolInvocations.map) to include aria-live="polite" (and optionally aria-atomic="true") so transitions from "pending" to "error" or result are announced to assistive tech.
Status: done

============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 287 to 300
Type: nitpick

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx around lines 287 - 300, PendingToolCard re-renders unnecessarily even when its prop toolName is unchanged; wrap the component with React.memo (e.g., export default React.memo(PendingToolCard) or const MemoPendingToolCard = memo(PendingToolCard)) and ensure React or memo is imported at the top of the file, keeping the component signature and props unchanged to preserve behavior.
Status: done

============================================================================
File: drizzle/0040_insights_engine_v3.sql
Line: 192 to 215
Type: nitpick

Prompt for AI Agent:
In @drizzle/0040_insights_engine_v3.sql around lines 192 - 215, Add indexes (or partial indexes) that include the is_active boolean for tables where queries commonly filter on active rows: create a composite index on geo_grid_configs (either (is_active, keyword_id) or a partial index WHERE is_active) to complement idx_geo_grid_configs_keyword, a composite index on competitor_tracking (e.g., (is_active, location_id) or partial WHERE is_active) to complement idx_competitor_tracking_location and unique_competitor_per_location, and a composite or partial index on scheduled_reports (e.g., (is_active, location_id) or partial WHERE is_active) to complement idx_reports_location and idx_reports_next_send; choose column order based on whether queries filter by is_active first or by the other column, and prefer partial indexes WHERE is_active = true if only active rows are queried.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 56 to 76
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx around lines 56 - 76, The component uses a motion.div with role="gridcell" (see motion.div in geo-grid-card.tsx) which is less semantic for a grid; change to proper table cell markup by replacing or wrapping the motion.div with a (or use motion.td if your motion library supports it) and ensure the parent grid container is rendered as a with appropriate / structure so assistive tech sees a real grid; preserve all attributes (aria-label, tabIndex, initial/animate/whileHover/transition props, className from getRankColor(rank), style, and the inner ) when moving them onto the td/motion.td.
Status: done

============================================================================
File: drizzle/0040_insights_engine_v3.sql
Line: 187
Type: potential_issue

Prompt for AI Agent:
In @drizzle/0040_insights_engine_v3.sql at line 187, The FK constraint insight_predictions_target_keyword_id_keywords_id_fk on insight_predictions(target_keyword_id) uses ON DELETE NO ACTION which can leave dangling references; decide whether to use ON DELETE SET NULL or ON DELETE CASCADE, then drop and recreate that constraint accordingly: if choosing SET NULL ensure the target_keyword_id column on insight_predictions is nullable before recreating the FK with ON DELETE SET NULL; if choosing CASCADE no nullability change is needed—replace the existing constraint with a new FOREIGN KEY referencing public.keywords(id) with the chosen ON DELETE behavior.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx
Line: 257 to 276
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx around lines 257 - 276, The label wrapping each RadioGroupItem (in the map that renders GridSizeVisual and the span) should explicitly associate to the radio by adding an htmlFor that matches the radio id (grid-${size}) rather than relying solely on wrapping; update the label element that currently uses key={size} to include htmlFor={grid-${size}} and ensure RadioGroupItem keeps id={grid-${size}}, so screen readers correctly link the label, the input (RadioGroupItem) and the visual component (GridSizeVisual) and the selected state gridSize remains unchanged.
Status: done

============================================================================
File: lib/ai/tools.ts
Line: 1520 to 1559
Type: potential_issue

Prompt for AI Agent:
In @lib/ai/tools.ts around lines 1520 - 1559, The handler update_location_info currently warns but still accepts invalid Google category IDs for primaryCategory and additionalCategories and only capitalizes the first letter of the displayName; change it to validate strictly like update_profile_field: for primaryCategory (symbol: primaryCategory) only assign updateData.primaryCategory/primaryCategoryId and push "primaryCategory" to updatedFields if the string startsWith("categories/gcid:") otherwise throw or return an error; for additionalCategories (symbol: additionalCategories) validate every entry and if any entry fails the startsWith check reject the entire call (or throw) instead of silently mapping invalid values; when building displayName from a valid categoryId (symbol: updateData.additionalCategories mapping) convert to Title Case by splitting on ":"/"/"/" and underscores/spaces and capitalizing each word (e.g., "night_club" → "Night Club") before assigning displayName and categoryId. Ensure no updatedFields are pushed for invalid inputs.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 9
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx at line 9, The imported symbol "Map" from "lucide-react" shadows the global Map; rename the import (e.g., import { Map as MapIcon, RefreshCw, TrendingUp }) and update all usages of the Map component within this file (replace references with ) — this mirrors the same fix applied in geo-grid-setup.tsx and addresses the occurrences currently using the Map identifier in this module.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx
Line: 156 to 162
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx around lines 156 - 162, The useEffect that syncs coordinates currently depends on the object defaultCenter which can cause unnecessary runs due to object reference changes; modify the effect to depend on primitive values instead (use defaultCenter?.lat and defaultCenter?.lng in the dependency array) and keep the body that calls setCenterLat(defaultCenter.lat) and setCenterLng(defaultCenter.lng) only when those primitives are present/changed so the effect fires only when lat/lng actually change.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/rank-tracking-section.tsx
Line: 37 to 41
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/rank-tracking-section.tsx around lines 37 - 41, The container div in RankTrackingSection uses aria-label without a role, which is invalid; update the element (the div with className "space-y-6" used for loading state in rank-tracking-section.tsx) to either add role="region" or convert it to a semantic and keep the aria-label="Loading rank tracking data" so the label is valid and accessible; ensure the change targets the loading wrapper in the RankTrackingSection component.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/loading.tsx
Line: 36 to 50
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/loading.tsx around lines 36 - 50, The grid uses a fixed "grid-cols-4" which causes overflow on small screens; update the container classes where the grid is rendered (the div wrapping the Card components) to use responsive Tailwind breakpoints (e.g., grid-cols-1, sm:grid-cols-2, md:grid-cols-3, lg:grid-cols-4) so the Card/CardContent skeletons reflow on mobile/tablet; keep the existing Card and CardContent markup and only change the className on the grid div to apply responsive columns and appropriate gap if needed.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx
Line: 381 to 404
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx around lines 381 - 404, The three-column layout uses a fixed "grid-cols-3" which will overflow on small screens; update the container and column span to responsive Tailwind classes (e.g., change "grid grid-cols-3 gap-6" to a responsive set like "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6") and make the performance chart column responsive (replace "col-span-2" with a responsive span such as "sm:col-span-2" or "lg:col-span-2") so PerformanceChart (using data.dailyBreakdown and period) stacks properly on small viewports while preserving the two-column emphasis on larger screens.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx
Line: 647 to 673
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx around lines 647 - 673, The filter buttons currently rely on the default HTML button type (which is "submit") and can unintentionally submit surrounding forms; update the rendered button element in the filter rendering (the that calls setFilter(f) and uses aria-selected={filter === f}) to include an explicit type="button" attribute so these controls do not trigger form submission when clicked.
Status: done

============================================================================
File: lib/ai/tools.ts
Line: 1659 to 1683
Type: nitpick

Prompt for AI Agent:
In @lib/ai/tools.ts around lines 1659 - 1683, The current code builds %${escapedQuery}% inline when calling ilike(googleCategories.displayName, %${escapedQuery}%) which may bypass drizzle-orm parameterization—change this to pass a parameterized value (e.g., compute the wildcard string in a local variable and ensure it is passed as a bound parameter through the ORM rather than string-interpolating into the query) and keep using escapeLikePattern for LIKE metacharacters; additionally add validation/sanitization for the region and language inputs before calling db.select (e.g., validate region against allowed region codes and language against allowed language codes or enforce a strict regex) so eq(googleCategories.regionCode, region) and eq(googleCategories.languageCode, lang) cannot receive arbitrary strings.
Status: done

============================================================================
File: components/reviews/get-review-link-dialog.tsx
Line: 533 to 553
Type: potential_issue

Prompt for AI Agent:
In @components/reviews/get-review-link-dialog.tsx around lines 533 - 553, The label element is not associated with the control group—change the container to use an accessible group pattern: wrap the options in an element with role="group" and an id (e.g., create an id for the group heading currently rendered by the text from posterStyles) and then add aria-labelledby referencing that id; for each option button (the map over (Object.keys(posterStyles) as PosterStyle[])) add type="button" and aria-pressed={selectedStyle === key} so screen readers get the selection state, and keep using setSelectedStyle and selectedStyle as the selection handlers/state.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/rank-tracking-section.tsx
Line: 138 to 152
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/rank-tracking-section.tsx around lines 138 - 152, The handler handleRefreshAll currently awaits onRefreshAll but the prop onRefreshAll is typed as () => void; update the prop/type signature for onRefreshAll to return Promise (or a Promise if appropriate) so rejections are catchable, then keep the await in handleRefreshAll (ensure callers return a Promise), or alternatively remove the await and treat it as synchronous; reference onRefreshAll and handleRefreshAll and update any prop/interface where onRefreshAll is declared so setIsRefreshing and the try/catch correctly handle async behavior.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 494 to 508
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx around lines 494 - 508, The formatTimeAgo function returns "0m ago" for times under a minute and produces incorrect output for future dates; update formatTimeAgo to clamp negative diffs (treat future dates as "just now" or "in 0m") and add a minimum threshold for very recent times (e.g., return "just now" when diffMs =0, compute minutes/hours/days from that normalized value, and return a friendly string for the sub-minute case instead of "0m ago".
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx
Line: 874 to 884
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx around lines 874 - 884, Replace the hardcoded locationName prop passed to AIReplyDialog ("Your Business") with the same fallback used elsewhere: use locationData?.name || "Your Business"; update the AIReplyDialog invocation (the JSX that renders when selectedReview is truthy) to pass locationName={locationData?.name || "Your Business"} so it matches the GetReviewLinkDialog pattern and uses the actual location name when available while keeping the fallback.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx
Line: 8
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx at line 8, Rename the imported icon to avoid shadowing the global Map constructor: change the import from "Map" to "MapIcon" in the import statement that currently reads import { Map, Settings2, Grid3X3, Loader2 } from "lucide-react";, and then update all usages of the icon in this file (references currently using Map — e.g., the icon usages at the locations corresponding to lines where Map is rendered, noted in the comment around the usages at lines 231 and 377) to use MapIcon instead so the global Map constructor is not shadowed.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx
Line: 825 to 827
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx around lines 825 - 827, The per-review isSelected check uses selectedReviews.some((r) => r.id === review.id) causing O(n²) behavior; replace that with a memoized Set of selected IDs (e.g., const selectedReviewIds = useMemo(() => new Set(selectedReviews.map(r => r.id)), [selectedReviews])) and change the check to selectedReviewIds.has(review.id) inside the render where isSelected is set (refer to selectedReviews, review, and the isSelected prop in the reviews rendering block) so look up becomes O(1) and is recalculated only when selectedReviews changes.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/error.tsx
Line: 66 to 73
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/error.tsx around lines 66 - 73, The Button currently uses window.location.href causing a full reload; convert to Next.js client navigation by making the component a client component (add "use client" at the top if missing), import useRouter from 'next/navigation', call const router = useRouter() in the component, and replace onClick={() => (window.location.href = "/dashboard")} with onClick={() => router.push('/dashboard')}; identify the Button instance in error.tsx and update the handler and imports accordingly.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx
Line: 169 to 195
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-setup.tsx around lines 169 - 195, The loadPreview function currently swallows errors (logs to console only) so users get no feedback; update the catch block in loadPreview to surface the failure to the UI by either calling the app's toast/error API (e.g., useToast().error or showToast) with a clear message that preview failed and the error message, and/or set a local state like previewError via setPreviewError to render an inline error; keep setIsLoadingPreview(false) in finally, and consider clearing previewPoints on error (call setPreviewPoints([])) so the UI doesn't show stale data; reference loadPreview, previewGridAction, setIsLoadingPreview, setPreviewPoints (and add/use previewError/setPreviewError or the global toast hook) when making the change.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx
Line: 11
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx at line 11, The imported symbol named "Map" shadows the global Map constructor—rename the import (for example to MapComponent or MapView) in the import list where "Map" is declared and update every usage of that imported symbol (the JSX/identifier currently written as Map in this component, including the usage referenced in the review) to the new name so you no longer shadow the global Map while preserving the component reference.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/overview-client.tsx
Line: 113 to 116
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/overview-client.tsx around lines 113 - 116, The const \_hasPendingTasks is dead code—either remove the unused variable or wire it into the UI logic: locate the computation of \_hasPendingTasks (uses briefData.reviewDrafts and briefData.suggestedPosts) and either delete that declaration entirely or use it to drive a visible indicator (e.g., pass it into the component props/state that renders a pending-tasks badge or conditionally render a UI element when \_hasPendingTasks is true) so the computed value is consumed.
Status: done

============================================================================
File: app/actions/insights.ts
Line: 392 to 396
Type: nitpick

Prompt for AI Agent:
In @app/actions/insights.ts around lines 392 - 396, The getSearchKeywordsSchema currently hardcodes year range 2020–2030; compute a dynamic upper bound (e.g., const currentYear = new Date().getFullYear()) and replace the hardcoded .max(2030) on the year field with .max(currentYear + 5) (keeping .min(2020) if desired), leaving locationId and month validators unchanged so getSearchKeywordsSchema uses a dynamic future-proof range.
Status: done

============================================================================
File: hooks/use-throttled-action.ts
Line: 72
Type: nitpick

Prompt for AI Agent:
In @hooks/use-throttled-action.ts at line 72, The timeoutRef declaration uses NodeJS.Timeout which ties the code to @types/node; change the type to ReturnType for cross-environment compatibility by updating the timeoutRef line (timeoutRef, useRef) to use ReturnType | null so browser/isomorphic builds work without Node types.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx
Line: 392 to 421
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx around lines 392 - 421, The formatTimeAgo function currently returns hardcoded English strings; update it to use the component's i18n translator or Intl.RelativeTimeFormat so text is localizable: change formatTimeAgo signature to accept the t function (e.g., formatTimeAgo(date: Date, t: (key:string, opts?:any)=>string)) or use Intl.RelativeTimeFormat and call t for static labels, then replace all hardcoded strings ("Never", "Just now", "m ago", "h ago", "d ago") with translation keys like "never", "just_now", "minutes_ago"/"hours_ago"/"days_ago" (or the formatted Intl output), and update all callers of formatTimeAgo in this file to pass the useTranslations("insights") t function.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx
Line: 47 to 53
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/geo-grid-card.tsx around lines 47 - 53, Extract the pure helper getRankColor out of the React component and remove its useCallback wrapper: locate the function currently defined as const getRankColor = useCallback((rank: number | null): string => { ... }, []); and convert it to a top-level exported (or module-scoped) function getRankColor(rank: number | null): string { ... } so the memoized component no longer calls useCallback; update any imports/usages in the component to reference the top-level getRankColor and delete the unused useCallback import if it becomes unnecessary.
Status: done

============================================================================
File: lib/google/types/performance.ts
Line: 303 to 308
Type: potential_issue

Prompt for AI Agent:
In @lib/google/types/performance.ts around lines 303 - 308, formatDateString currently builds the YYYY-MM-DD string using local timezone methods which can cause date drift across timezones; change it to use UTC methods (getUTCFullYear, getUTCMonth, getUTCDate) in the formatDateString function so the output is timezone-independent and consistent for cache keys/API requests, preserving the same zero-padding logic for month/day.
Status: done

============================================================================
File: hooks/use-throttled-action.ts
Line: 94 to 124
Type: potential_issue

Prompt for AI Agent:
In @hooks/use-throttled-action.ts around lines 94 - 124, When leading=true and trailing=false the current logic falls through to the default immediate execution; fix this in use-throttled-action by adding a branch after the trailing-check that drops calls occurring within the delay window when trailing is false: detect when timeSinceLastCall < delay and trailing === false (and leading true if you want explicitness), and return a dropped-result (e.g. undefined as R or Promise.resolve(undefined) consistent with the function's return shape) instead of allowing the code at the end (lastCallRef.current = now; return actionRef.current(...args)) to run; update references around lastCallRef, timeoutRef, actionRef and the existing leading/trailing checks to place this early return before the final default execution.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx
Line: 224 to 238
Type: refactor_suggestion

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx around lines 224 - 238, Replace the ARIA-role div table with native semantic table markup in keywords-table.tsx: change the outer to a , the screen-reader header group ( and its children) to a proper with and elements, and the body group () to a containing and cells for each row rendered by the component (including the motion.div row renderers); if animations currently use motion.div for row transitions, either wrap the animated content inside … or switch to CSS table-display animations so the semantic ///// structure is preserved.
Status: done

============================================================================
File: lib/google/performance-service.ts
Line: 684 to 717
Type: potential_issue

Prompt for AI Agent:
In @lib/google/performance-service.ts around lines 684 - 717, The unbounded do...while loop in performance-service.ts (around the pagination that uses nextPageToken, safeGoogleFetch, and pushes into allKeywords) needs a safety limit to prevent infinite pagination or memory exhaustion; add a page counter and an optional total-items cap (e.g., MAX_PAGES and MAX_KEYWORDS constants), increment the counter each iteration and break the loop (and log a warning) if the page count exceeds MAX_PAGES or allKeywords.length exceeds MAX_KEYWORDS, and ensure nextPageToken is still honored otherwise so normal pagination continues safely.
Status: done

============================================================================
File: lib/google/performance-service.ts
Line: 532 to 539
Type: potential_issue

Prompt for AI Agent:
In @lib/google/performance-service.ts around lines 532 - 539, The clearExpiredCache function should be wrapped in a try-catch to avoid letting DB errors crash maintenance tasks: surround the await db.delete(...) call inside clearExpiredCache with try/catch, catch any thrown error from db.delete/locationPerformanceCache operations, log the error (use the project logger if available, otherwise console.error) including context like "clearExpiredCache failed", and return a safe numeric fallback (e.g., 0) instead of letting the exception propagate; keep the existing return type and still return result.length on success.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx
Line: 14
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/keywords-table.tsx at line 14, The imported symbol "Map" shadows the global Map constructor; rename the import (e.g., to KeywordMap or MapComponent) in the import list and update all usages (notably the instance referenced on line 320) to the new name so the linter and readers aren't confused and the global Map remains unshadowed.
Status: done

============================================================================
File: lib/google/performance-service.ts
Line: 49 to 171
Type: nitpick

Prompt for AI Agent:
In @lib/google/performance-service.ts around lines 49 - 171, Update the error responses from getLocationPerformance to include an isRetryable boolean and extend the PerformanceServiceResult type to declare isRetryable?: boolean; specifically, when catching an error check for GoogleApiError and surface its retry information (e.g., return { success: false, cached: false, error: Google API Error: ${error.message}, isRetryable: error.isRetryable ?? false }), and for non-GoogleApiError cases include isRetryable: false (or derive from error if available) so all returned error objects from getLocationPerformance include the isRetryable flag.
Status: done

============================================================================
File: lib/services/ai-learning-service.ts
Line: 250 to 277
Type: nitpick

Prompt for AI Agent:
In @lib/services/ai-learning-service.ts around lines 250 - 277, The loop is awaiting recordMemory for each pattern sequentially causing N writes; instead collect the payloads and perform a batch write or parallelize the calls: build an array of memory entries (using locationId, computed memoryType, key learned\_${pattern.type}, the value object with value, confidence, reviewId, learnedAt, and the metadata object with sourceType, sourceInteractionId, confidence, generateEmbedding) inside the for loop and then call the batch API (or Promise.all on recordMemory calls) once outside the loop; update references to recordMemory, patterns, locationId, memoryType, and the metadata shape so the batch call submits the same objects currently passed individually.
Status: done

============================================================================
File: app/actions/dashboard-bridge.ts
Line: 234
Type: nitpick

Prompt for AI Agent:
In @app/actions/dashboard-bridge.ts at line 234, The destructured variable dbClient (from const { user, db: dbClient } = ctx) is unused; either remove db: dbClient from the destructuring to eliminate the unused variable or, if the DB client is intended to be used, reference the dbClient symbol where needed (e.g., replace any direct ctx.db usage with dbClient or add the needed DB calls). Update the line with const { user } = ctx if removing, or add the required usage of dbClient in the function (ensure no linter warnings remain).
Status: done

============================================================================
File: lib/services/ai-learning-service.ts
Line: 275
Type: nitpick

Prompt for AI Agent:
In @lib/services/ai-learning-service.ts at line 275, The inline comment next to the generateEmbedding property uses non-English text; replace that Arabic comment with an English equivalent (e.g., "Required to enable Semantic Search (RAG)") so comments remain consistent and accessible—update the comment adjacent to generateEmbedding within the same block in ai-learning-service.ts.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/overview-client.tsx
Line: 193 to 244
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/overview-client.tsx around lines 193 - 244, The async loadChatHistory in the useEffect can update state after locationId changes; guard against this by adding a cancellation flag (e.g., let cancelled = false) inside the effect, check cancelled before calling setChatId, setMessages, lastSavedMessagesRef, setIsLoadingHistory and setHistoryLoaded, and return a cleanup function that sets cancelled = true so any pending promise resolution is ignored for stale locationId; apply these checks in the loadChatHistory function (referencing getOrCreateTabChatAction, getChatMessagesAction, setChatId, setMessages, lastSavedMessagesRef) to avoid stale updates.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/section-tabs.tsx
Line: 117 to 135
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/section-tabs.tsx around lines 117 - 135, The tab buttons in SectionTabs (the rendering inside the map for tab.id) lack an explicit type and will default to "submit" within a form; add type="button" to that button element so clicks don't submit forms (this affects the element that uses activeSection, onSectionChange, handleKeyDown and tab.disabled).
Status: done

============================================================================
File: components/dashboard/overview/TonightsBrief.tsx
Line: 117 to 118
Type: nitpick

Prompt for AI Agent:
In @components/dashboard/overview/TonightsBrief.tsx around lines 117 - 118, The component TonightsBrief declares a required prop locationName in TonightsBriefProps but immediately discards it as \_locationName; either use that prop for personalization in the component render/logic (rename \_locationName -> locationName and pass it into the JSX where the docstring implies), or change TonightsBriefProps to make locationName optional and update callers accordingly; search for the TonightsBrief component and the type TonightsBriefProps to apply the chosen fix and keep prop usage consistent.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/section-tabs.tsx
Line: 138 to 150
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/section-tabs.tsx around lines 138 - 150, The "coming soon" string badge lacks an accessible label; update the Badge render logic in section-tabs.tsx (where tab.badge is handled) to provide an aria-label for non-numeric badges (e.g., when typeof tab.badge === "string") by calling the i18n translator (t) with a descriptive key such as t("badge_status", { label: tab.badge }) or a specific key like t("status_coming_soon") so screen readers know it's a status indicator; ensure the existing aria-label branch for numbers (t("keywords_tracked", { count: tab.badge })) remains unchanged and only the string branch is augmented.
Status: done

============================================================================
File: lib/services/ai-learning-service.ts
Line: 306 to 317
Type: potential_issue

Prompt for AI Agent:
In @lib/services/ai-learning-service.ts around lines 306 - 317, The mapping over memories that start with "learned*" currently unsafely asserts m.value as { value?: string; confidence?: number }; add a runtime guard (e.g., a helper like isLearnedMemoryValue) to verify m.value is an object and that its value and confidence have the expected types before reading them, and in the map for those symbols (memories, m, m.key.startsWith("learned*")) use the guard to safely extract value.value and value.confidence with sensible fallbacks (empty string / 0) and preserve usageCount extraction similarly if present.
Status: done

============================================================================
File: app/actions/dashboard-bridge.ts
Line: 255 to 257
Type: nitpick

Prompt for AI Agent:
In @app/actions/dashboard-bridge.ts around lines 255 - 257, The avgConfidence calculation uses a redundant "|| 0" because using (preferences.length || 1) already prevents division by zero; update the avgConfidence logic in dashboard-bridge.ts (the expression that computes avgConfidence from preferences.reduce) to remove the trailing "|| 0" and instead explicitly return 0 for empty preferences (e.g., use a conditional: if preferences.length === 0 return 0 else compute sum / preferences.length), referencing the avgConfidence variable and the preferences.reduce usage to locate the code.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx
Line: 225 to 273
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx around lines 225 - 273, The effect creates an AbortController but never passes its signal to the API call, so controller.abort() cannot cancel the request; update the fetchData call to pass controller.signal into getInsightsPerformance (e.g., add a signal parameter to the getInsightsPerformance invocation and to its implementation) if that function supports aborting, and keep the existing mounted/signal checks, OR remove the AbortController and all checks against controller.signal.aborted (lines referencing controller, controller.signal, and AbortController) and rely solely on the mounted flag to prevent state updates after unmount; locate getInsightsPerformance, fetchData, and the AbortController usage to apply the change.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/overview-client.tsx
Line: 247 to 300
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/overview-client.tsx around lines 247 - 300, The effect's cleanup captures stale messagesToSave/messagesJson and sets lastSavedMessagesRef.current before the async save resolves, causing lost updates; change to store the latest messages and json in refs (e.g. latestMessagesRef, latestMessagesJsonRef) whenever messages change, let the timeout callback and cleanup read from those refs instead of closed-over variables, and in the cleanup: clear the timeout, then if latestMessagesJsonRef.current !== lastSavedMessagesRef.current perform a fire-and-await saveChatMessagesAction using latestMessagesRef.current and only update lastSavedMessagesRef.current after the awaited save succeeds (and handle errors), ensuring saveTimeoutRef is cleared and not reused.
Status: done

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 1358 to 1445
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 1358 - 1445, In checkDeadCode(), update the exported-issue labels and messages to reflect this is a heuristic: change the rule string from "unused-export" to "potentially-unused-export" in both places where issues.push is called, and modify the per-export message and the summary message (the message fields in the issues.push that use exp.name and the ${unusedCount - 5} more... message) to append a short note like "Manual verification required — this is a heuristic detection." Keep severity as "info" and leave the rest of the logic (exports map, unusedCount, and issues accumulation) unchanged.
Status: done
============================================================================
File: scripts/pre-deploy-audit.ts
Line: 197 to 208
Type: potential_issue

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 197 - 208, The current stripCommentsAndStrings function's template-literal regex (in stripCommentsAndStrings) can't handle nested template literals; replace the heuristic regex with a proper parser-based approach: parse the code using the TypeScript compiler API (ts.createSourceFile) or a JS parser (e.g., Acorn/Esprima), then walk tokens/AST to remove or replace comment, string, and TemplateLiteral nodes, ensuring nested ${...} templates are handled correctly; update stripCommentsAndStrings to call that parser-based sanitizer (or, if opting to keep a heuristic, add a clear comment and tests demonstrating the limitation).
Status: done
============================================================================
File: scripts/pre-deploy-audit.ts
Line: 589 to 603
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 589 - 603, The current useEffectFetchPattern regex in scripts/pre-deploy-audit.ts (symbol: useEffectFetchPattern) misses nested braces and the function-form useEffect; replace this heuristic with a more robust approach: either parse the file with an AST parser (e.g., @babel/parser/estree) and detect useEffect CallExpressions that contain fetch/await/.then or, if you must keep a regex, extend the pattern to also match useEffect(function ... ) and avoid [^}]\* by using a non-greedy multi-line matcher or a balanced-brace-aware scan helper; also update the message emitted for rule "no-useEffect-fetch" (and/or add a verbose flag) to explicitly state this is a heuristic and may produce false negatives so users are aware.
Status: done
============================================================================
File: scripts/pre-deploy-audit.ts
Line: 1504 to 1514
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 1504 - 1514, The existing heuristic detecting missing loading states (checks on content.includes("await ") && content.includes('"use client"') and then for variable names isLoading/isPending/loading) is too brittle; update the check in scripts/pre-deploy-audit.ts around the content inspection to either broaden pattern matching (use a regex that detects ".loading", "=== 'loading'", "=== \"loading\"", /\\b(isLoading|isPending|loading|pending|status\\s===\\s['\"]loading['\"])\\b/ or patterns like /\\b\\.loading\\b/ and /\\bstatus\\s===\\s['\"]loading['\"]/ to catch property access and comparisons) or else lower the confidence by changing the issue severity or rule payload (e.g., change severity from "info" to "hint" or add a confidence field) before pushing the issue (the block that calls issues.push with rule "missing-loading-state"); implement one of these fixes so the audit is less noisy.
Status: done
============================================================================
File: scripts/pre-deploy-audit.ts
Line: 605 to 636
Type: potential_issue

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 605 - 636, The "use client" interactivity check currently builds hasInteractivity from a limited set of strings; extend that check to include additional React hooks and common third‑party client hooks to avoid false positives by adding checks for "useContext", "useReducer", "useLayoutEffect", "useId", "useSyncExternalStore" and common library hooks such as "useQuery", "useMutation", and "useAtom" in the same hasInteractivity expression (the variables/content checked before issues.push with rule "unnecessary-use-client") so files that legitimately use those hooks won't be flagged.
Status: done
============================================================================
File: app/data/overview.ts
Line: 427 to 450
Type: nitpick

Prompt for AI Agent:
In @app/data/overview.ts around lines 427 - 450, Two sequential queries (selecting googleAccounts into userAccounts then querying locations with inArray on userAccounts.map) should be combined into a single DB query to avoid the extra round trip: replace the two-step logic that uses userAccounts and userLocations with one query that joins locations to googleAccounts (join locations.accountId = googleAccounts.id) and filters googleAccounts.profileId = userId (or use a subquery select of googleAccounts.id where profileId = userId), using the same db.select call used currently; update any references to userAccounts.map(...) to use the single result set and keep symbol names locations, googleAccounts, profileId, accountId, userAccounts only as needed for clarity.
Status: done

============================================================================
File: app/data/insights.ts
Line: 362 to 366
Type: nitpick

Prompt for AI Agent:
In @app/data/insights.ts around lines 362 - 366, The alert messages for ranking drops are hardcoded in alerts.push — replace the literal English strings used in the title and description for the object created for declinedKeywords with calls to the i18n translation function (use the same i18n helper used elsewhere in the project, e.g., t or i18n.t) and pass interpolation variables (term, previousRank, currentRank, drop) so the title and description become localized; update the code that constructs the object for declinedKeywords (where alerts.push is called) to use translation keys like "insights.rankingDropped.title" and "insights.rankingDropped.description" with the appropriate interpolation params.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 46 to 50
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx around lines 46 - 50, The duplicate localeMap declaration used to compute bcp47Locale in both formatMonth and getMonthOptions should be extracted to a single module-level constant; remove the local localeMap copies inside formatMonth and getMonthOptions, add a top-level const (e.g. LOCALE_MAP) and import/use that constant when computing bcp47Locale in the formatMonth and getMonthOptions functions so both functions reference the same map.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx
Line: 300 to 304
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx around lines 300 - 304, Duplicate localeMap and bcp47Locale logic is used in multiple components; extract it into a shared utility function (e.g., export function getBcp47Locale(locale: string): string) and replace the inline const localeMap and const bcp47Locale usages in components like performance-chart and search-keywords-card to import and call getBcp47Locale(locale). Ensure the new utility exports a typed mapping for "en" -> "en-US", "ar" -> "ar-SA" and falls back to the original locale string, update imports in the affected components, and run type checks to confirm no typing regressions.
Status: done

============================================================================
File: app/data/overview.ts
Line: 508 to 518
Type: potential_issue

Prompt for AI Agent:
In @app/data/overview.ts around lines 508 - 518, The mapping over m in app/data/overview.ts unsafely asserts m.value's shape; add a runtime type guard (e.g., isObservationValue(obj): obj is { observation?: string; value?: string }) and use it inside the .map block to check m.value before reading observation/value, falling back to "" when the guard fails; ensure confidence still defaults to 0 and category is computed from m.key as before, so the mapper returns a safe object even if m.value is null/unexpected.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 172
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx at line 172, The skeleton Card used in search-keywords-card.tsx is missing accessibility attributes; update the Card element rendered as the loading skeleton (the same component instance used as the fallback) to include aria-busy="true" and an appropriate aria-label (e.g., "Loading search keywords") to match the accessibility of StatCardSkeleton in stats-cards.tsx so screen readers detect the loading state.
Status: done

============================================================================
File: scripts/pre-deploy-audit.ts
Line: 1287 to 1329
Type: nitpick

Prompt for AI Agent:
In @scripts/pre-deploy-audit.ts around lines 1287 - 1329, The DFS recursion in detectCycle ignores the boolean result from recursive calls, causing redundant traversal; change the calls to check and propagate the return value: inside the inner loop over possiblePaths replace detectCycle(possiblePath, [...pathStack]) with if (detectCycle(possiblePath, [...pathStack])) return true; and likewise in the outer for loop over importGraph.keys() check the result of detectCycle(file, []) and break/return early (e.g., if (detectCycle(file, [])) break;) so that once a cycle is found the recursion unwinds and further traversal is avoided.
Status: done
============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 343 to 358
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx around lines 343 - 358, The month in the SearchKeywordsCard component lacks an accessible name; update the (the element that reads/writes selectedMonth and calls setSelectedMonth on change) to include a descriptive aria-label (e.g., "Select month" or "Select reporting month") so screen readers can identify its purpose; ensure the label text clearly describes the control and keep it in the select element rather than relying solely on visual text.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/insights-header.tsx
Line: 25 to 32
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/insights-header.tsx around lines 25 - 32, The props interface InsightsHeaderProps is currently declared but not exported; export it so consumers can import and type their handlers/callbacks; update the interface declaration for InsightsHeaderProps to be exported (e.g., export interface InsightsHeaderProps) so external components can reference it when implementing onPeriodChange, onRefresh, onExport, onAddKeyword, and isRefreshing.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx
Line: 307 to 322
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx around lines 307 - 322, The branches for period === "30d" and the else branch (presumably "90d") are identical; update the logic to either merge them into a single condition or make the 90d formatting different. Concretely, replace the separate blocks with either if (period === "7d") { return date.toLocaleDateString(bcp47Locale, { weekday: "short" }); } else if (period === "30d" || period === "90d") { return date.toLocaleDateString(bcp47Locale, { month: "short", day: "numeric" }); } or, if you want 90d to show only the month, change the else branch to return date.toLocaleDateString(bcp47Locale, { month: "short" }); while keeping references to period, date, and bcp47Locale unchanged.
Status: done

============================================================================
File: app/data/insights.ts
Line: 288 to 295
Type: potential_issue

Prompt for AI Agent:
In @app/data/insights.ts around lines 288 - 295, The current mapping uses a ternary that only recognizes 7 and 90 and otherwise always uses "30d", which misaligns when a different days value (e.g., 14) is passed; update the logic around getDateRange so it constructs the range from the actual days param (for example use ${days}d when days is a positive integer within allowed bounds) or explicitly validate/convert allowed values before calling getDateRange, referencing the days variable and the getDateRange call that produces start and end used by getLocationPerformance(locationId, start, end).
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx
Line: 250 to 265
Type: nitpick

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx around lines 250 - 265, The conditional guard checking data.mapsViews !== undefined is redundant because chartData always sets mapsViews (see the chartData transformation around lines where mapsViews/searchViews are assigned); remove the outer conditional block that surrounds the two metric rows (or replace it with an unconditional render) so the maps and search view rows always render, or if you intend to hide zero/empty values use a real condition like data.mapsViews > 0 and data.searchViews > 0; update the JSX in performance-chart.tsx (the component rendering those spans) accordingly.
Status: done

============================================================================
File: app/data/insights.ts
Line: 190 to 295
Type: nitpick

Prompt for AI Agent:
In @app/data/insights.ts around lines 190 - 295, Run the independent database query that fills keywordsData and the external call getLocationPerformance concurrently to reduce latency: compute the date range via getDateRange(...) first, then start both the keywords query (the db.select(...) that produces keywordsData) and getLocationPerformance(locationId, start, end) in a Promise.all, await both results, then continue to build keywordIds and fetch historyData (which depends on keywordIds) and proceed with historyByKeyword, keywordsWithHistory, and stats calculations as before; keep existing error handling, MAX_HISTORY_RECORDS limit, and references to keywordsData, historyData, keywordIds, historyByKeyword, and performanceResult.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 120 to 124
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx around lines 120 - 124, The animation delay uses the keyword's numeric rank (delay: rank 0.03) which yields very long delays for high ranks; change the delay source to the list index/position (e.g., use a passed-in index or array position) and clamp the resulting delay to a reasonable maximum (or use Math.min) so transition.delay in the motion.div is based on position rather than rank; update the component props/parent map to pass an index if needed and replace references to rank 0.03 in the transition delay with the new indexed-and-clamped value.
Status: done

============================================================================
File: app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx
Line: 242 to 282
Type: potential_issue

Prompt for AI Agent:
In @app/(dashboard)/dashboard/locations/[id]/insights/\_components/rank-tracking/search-keywords-card.tsx around lines 242 - 282, The effect in useEffect that defines fetchKeywords currently includes the translation function t in its dependency array causing unnecessary refetches; remove t from the dependency array and ensure any translated strings are computed outside the effect (e.g., compute const failedLoadMsg = t("failed_load_keywords") or store a stable ref) and use that value inside fetchKeywords, leaving useEffect dependencies as [locationId, selectedMonth]; update references to setError to use the precomputed failedLoadMsg (or stable ref) and keep getSearchKeywordsAction, fetchKeywords, setData, setCurrentPage and setIsLoading usage unchanged.
Status: done

============================================================================
File: app/actions/ai-learning.ts
Line: 3 to 9
Type: potential_issue

Prompt for AI Agent:
In @app/actions/ai-learning.ts around lines 3 - 9, The draft lookup currently queries reviewDrafts by draftId alone and then derives locationId, allowing users to target drafts from other tenants; update the query in app/actions/ai-learning.ts to join reviewDrafts → locations → google_accounts and add a filter by user.id (the authenticated user's id) before proceeding to derive locationId or call recordMemory/recordInsight; ensure the same ownership check is applied in the other block referenced (the similar logic around the 216-229 region) so both paths validate profiles → google_accounts → locations chain and reject mismatched ownership.
Status: done
============================================================================
File: app/api/agent/pending-actions/route.ts
Line: 26 to 35
Type: refactor_suggestion
Status: done

Prompt for AI Agent:
In @app/api/agent/pending-actions/route.ts around lines 26 - 35, The GET handler (export async function GET) lacks any rate limiting which can allow abuse; add a rate limit check at the start of GET using your chosen limiter (e.g., Upstash Ratelimit) and reject requests early with NextResponse when the limit is exceeded; integrate the limiter instance (created outside the handler) and call it inside GET before creating the Supabase client (createClient) and before auth.getUser(), returning a 429 JSON response on limit hit and proceeding only when allowed.

============================================================================
File: app/api/agent/pending-actions/route.ts
Line: 140 to 145
Type: potential_issue
Status: done

Prompt for AI Agent:
In @app/api/agent/pending-actions/route.ts around lines 140 - 145, The catch block currently calls console.error("[Pending Actions API] Error:", error) which may leak sensitive info; replace this with a sanitized logging approach in the same catch (the block that returns NextResponse.json(...)) — e.g., generate an opaque errorId, log only a generic message and that errorId (and, if you have a secure logger or processLogger available, send the full error there), and return the 500 response including the errorId instead of the raw error; update the catch surrounding NextResponse.json so it no longer prints the raw error object.

============================================================================
File: components/agent/tool-message-renderer.tsx
Line: 306 to 312
Type: nitpick
Status: done

Prompt for AI Agent:
In @components/agent/tool-message-renderer.tsx around lines 306 - 312, The passed callback props to ToolMessageRenderer (onApproveReply, onPublishPost, onActionClick) are unstable and will be re-created on every parent render, causing children like ReplyApprovalCard to re-run effects or lose memoization; fix this by stabilizing these handlers in the parent (wrap the functions passed into ToolMessageRenderer with React.useCallback or otherwise memoize them) or explicitly document that ToolMessageRenderer expects already-stable callbacks, and ensure any internal forwarding inside ToolMessageRenderer simply forwards the stable references without recreating them.
